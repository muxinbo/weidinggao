from collections import defaultdict
from contextlib import asynccontextmanager
from pathlib import Path
import json
import logging
import time

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from . import assist, custom_scenario, engine, stream as llm_stream
from .config import LLM_ENABLED, LLM_MODEL, STATIC_DIR
from .db import dumps, get_conn, init_db, loads
from .models import (
    ChooseRequest,
    CreateDecision,
    CustomOptionRequest,
    CustomScenarioRequest,
    ExperimentComplete,
    OptionRequest,
    PathIdea,
    TheaterAskRequest,
)

DEMO_ID = "demo_major_transfer"
BOOT_TIME = time.time()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("draft")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="未定稿 Draft", version="1.0.0", lifespan=lifespan)


@app.exception_handler(Exception)
async def unhandled_exception(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(status_code=500, content={"detail": "服务器内部错误，请稍后再试"})

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://weidinggao.onrender.com",
        "http://127.0.0.1:8000",
        "http://localhost:8000",
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

_hits: dict[str, list[float]] = defaultdict(list)


def _rate_limit(key: str, limit: int = 12, window: int = 60) -> None:
    now = time.time()
    queue = _hits[key]
    queue[:] = [stamp for stamp in queue if now - stamp < window]
    if len(queue) >= limit:
        raise HTTPException(status_code=429, detail="提问太频繁，请稍后再试")
    queue.append(now)


def save_decision(decision: dict) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO decisions (id, profile_json, decision_json, version, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                profile_json=excluded.profile_json,
                decision_json=excluded.decision_json,
                version=excluded.version,
                updated_at=excluded.updated_at
            """,
            (
                decision["id"],
                dumps(decision["profile"]),
                dumps(decision),
                decision["version"],
                decision["created_at"],
                decision["updated_at"],
            ),
        )


def load_decision(decision_id: str) -> dict:
    with get_conn() as conn:
        row = conn.execute("SELECT decision_json FROM decisions WHERE id = ?", (decision_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="decision not found")
    return loads(row["decision_json"])


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "llm_enabled": LLM_ENABLED,
        "model": LLM_MODEL,
        "app": "draft",
        "version": "1.0.0",
        "uptime_seconds": int(time.time() - BOOT_TIME),
        "storage": "sqlite",
    }


@app.get("/api/meta")
def meta() -> dict:
    data = engine.catalog()
    data["demo_id"] = DEMO_ID
    data["llm_enabled"] = LLM_ENABLED
    return data


@app.post("/api/assist/path")
async def assist_path(req: PathIdea) -> dict:
    _rate_limit("assist:path", limit=20, window=60)
    return await assist.assist_path(req.idea, req.evidence)


@app.post("/api/scenarios/custom")
async def create_custom_scenario(body: CustomScenarioRequest) -> dict:
    _rate_limit("scenarios:custom", limit=6, window=60)
    raw_options = [o.strip() for o in (body.options or []) if o and o.strip()][:4]
    if raw_options:
        ideas = [
            {
                "label": o,
                "thesis": f"你写下的路径：{o}。先把它拆成四个可验证的阶段，而不是一次性押注。",
                "tradeoffs": ["信息仍然不足", "需要自己承担验证成本"],
            }
            for o in raw_options
        ]
        if len(raw_options) == 1:
            generated = await assist.generate_options(body.title, body.context)
            seen = {raw_options[0]}
            for idea in generated:
                label = str(idea.get("label") or "").strip()
                if label and label not in seen:
                    ideas.append(idea)
                    seen.add(label)
            ideas = ideas[:4]
    else:
        ideas = await assist.generate_options(body.title, body.context)
    scenario = custom_scenario.build_custom_scenario(
        body.title,
        body.context,
        body.deadline,
        body.reversibility,
        ideas,
        values=body.values,
    )
    return {"scenario": scenario}


@app.get("/api/demo")
def demo(reset: bool = False) -> dict:
    if not reset:
        with get_conn() as conn:
            row = conn.execute("SELECT decision_json FROM decisions WHERE id = ?", (DEMO_ID,)).fetchone()
        if row:
            decision = loads(row["decision_json"])
            decision["state"]["quality"] = engine.quality(decision)
            return decision
    decision = engine.new_decision(engine.demo_profile(), decision_id=DEMO_ID)
    save_decision(decision)
    return decision


@app.post("/api/decisions")
def create_decision(body: CreateDecision) -> dict:
    profile = body.profile.model_dump() if body.profile else None
    decision = engine.new_decision(profile, scenario_id=body.scenario_id, custom_scenario=body.scenario)
    save_decision(decision)
    return decision


@app.post("/api/decisions/import")
def import_decision(body: dict) -> dict:
    """Restore a locally cached decision after Render/SQLite data loss."""
    if not body.get("id") or not body.get("scenario") or not body.get("state"):
        raise HTTPException(status_code=400, detail="invalid decision payload")
    if not body.get("profile"):
        raise HTTPException(status_code=400, detail="decision profile missing")
    save_decision(body)
    return {"status": "ok", "id": body["id"]}


@app.get("/api/decisions/{decision_id}/export-json")
def export_decision_json(decision_id: str) -> dict:
    """Full decision JSON for client-side backup (localStorage / file)."""
    return load_decision(decision_id)


@app.get("/api/decisions/{decision_id}/verify")
def verify_decision(decision_id: str) -> dict:
    """Recompute the revision hash chain and return a tamper-evidence verdict."""
    return engine.verify_chain(load_decision(decision_id))


@app.get("/api/decisions/{decision_id}")
def get_decision(decision_id: str) -> dict:
    decision = load_decision(decision_id)
    decision["state"]["quality"] = engine.quality(decision)
    return decision


@app.post("/api/decisions/{decision_id}/theater")
def get_theater(decision_id: str, body: OptionRequest) -> dict:
    decision = load_decision(decision_id)
    try:
        result = engine.theater(decision, body.option_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="option not found")
    save_decision(decision)
    return result


@app.post("/api/decisions/{decision_id}/theater/ask")
async def theater_ask(decision_id: str, body: TheaterAskRequest) -> dict:
    _rate_limit(f"ask:{decision_id}", limit=12, window=60)
    decision = load_decision(decision_id)
    try:
        theater = engine.theater(decision, body.option_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="option not found")
    save_decision(decision)

    evidence = []
    for stakeholder in theater["stakeholders"]:
        for statement in stakeholder.get("statements", []):
            for item in statement.get("evidence_detail", []) or []:
                if item.get("id") not in {e.get("id") for e in evidence}:
                    evidence.append(item)
    pack = {
        "option": theater["option"]["label"],
        "thesis": theater["option"].get("thesis", ""),
        "stakeholders": [
            {
                "role": s.get("role"),
                "stance": s.get("stance"),
                "statements": [st.get("text") for st in s.get("statements", [])][:3],
            }
            for s in theater["stakeholders"]
        ],
        "evidence": evidence[:12],
        "question": body.question,
    }
    return await assist.theater_answer(pack)


@app.post("/api/decisions/{decision_id}/theater/ask-stream")
async def theater_ask_stream(decision_id: str, body: TheaterAskRequest) -> StreamingResponse:
    _rate_limit(f"ask-stream:{decision_id}", limit=12, window=60)
    decision = load_decision(decision_id)
    try:
        theater = engine.theater(decision, body.option_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="option not found")
    save_decision(decision)

    evidence = []
    for stakeholder in theater["stakeholders"]:
        for statement in stakeholder.get("statements", []):
            for item in statement.get("evidence_detail", []) or []:
                if item.get("id") not in {e.get("id") for e in evidence}:
                    evidence.append(item)
    pack = {
        "option": theater["option"]["label"],
        "thesis": theater["option"].get("thesis", ""),
        "stakeholders": [
            {
                "role": s.get("role"),
                "stance": s.get("stance"),
                "statements": [st.get("text") for st in s.get("statements", [])][:3],
            }
            for s in theater["stakeholders"]
        ],
        "evidence": evidence[:12],
        "question": body.question,
    }
    system = assist.THEATER_SYSTEM

    async def generate():
        buf = ""
        async for chunk in llm_stream.stream_theater_answer(system, json.dumps(pack, ensure_ascii=False)):
            yield f"data: {chunk}\n\n"
            try:
                parsed = json.loads(chunk)
            except json.JSONDecodeError:
                continue
            if parsed.get("type") == "delta":
                buf += parsed.get("text", "")
        parsed = assist._parse_json(buf) or {}
        if assist.is_echo_answer(str(parsed.get("text", "")), str(pack.get("question", ""))):
            parsed = {}
        else:
            parsed = await assist.repair_claims(parsed, pack)
        answer = assist.apply_evidence_guard(parsed, pack)
        yield f"data: {json.dumps({'type': 'final', 'answer': answer}, ensure_ascii=False)}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


@app.post("/api/decisions/{decision_id}/failure")
def get_failure(decision_id: str, body: OptionRequest) -> dict:
    decision = load_decision(decision_id)
    try:
        result = engine.failure(decision, body.option_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="option not found")
    save_decision(decision)
    return result


@app.get("/api/decisions/{decision_id}/experiments")
def get_experiments(decision_id: str, option_id: str | None = None) -> dict:
    decision = load_decision(decision_id)
    try:
        return {"experiments": engine.experiments(decision, option_id)}
    except ValueError:
        raise HTTPException(status_code=404, detail="option not found")


@app.post("/api/decisions/{decision_id}/experiments/{experiment_id}")
def complete_experiment(decision_id: str, experiment_id: str, body: ExperimentComplete) -> dict:
    decision = load_decision(decision_id)
    try:
        decision = engine.complete_experiment(decision, experiment_id, body.result, body.note)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    save_decision(decision)
    return decision


@app.post("/api/decisions/{decision_id}/choose")
def choose(decision_id: str, body: ChooseRequest) -> dict:
    decision = load_decision(decision_id)
    try:
        decision = engine.choose(decision, body.option_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    save_decision(decision)
    return decision


@app.post("/api/decisions/{decision_id}/custom")
def add_custom_option(decision_id: str, body: CustomOptionRequest) -> dict:
    decision = load_decision(decision_id)
    try:
        decision = engine.add_custom_option(
            decision, body.label, body.thesis, body.failure, body.experiment
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    save_decision(decision)
    return decision


@app.post("/api/decisions/{decision_id}/explain")
async def explain(decision_id: str) -> dict:
    _rate_limit(f"explain:{decision_id}", limit=6, window=60)
    decision = load_decision(decision_id)
    return await assist.explain_letter(decision)


@app.get("/api/decisions/{decision_id}/export", response_class=PlainTextResponse)
def export(decision_id: str) -> str:
    decision = load_decision(decision_id)
    return engine.export_markdown(decision)


if STATIC_DIR.exists() and (STATIC_DIR / "index.html").exists():
    app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
