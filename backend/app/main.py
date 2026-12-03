from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from fastapi.staticfiles import StaticFiles

from . import assist, engine
from .config import LLM_ENABLED, LLM_MODEL, STATIC_DIR
from .db import dumps, get_conn, init_db, loads
from .models import ChooseRequest, CreateDecision, CustomOptionRequest, ExperimentComplete, OptionRequest, PathIdea

DEMO_ID = "demo_major_transfer"


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="未定稿 Draft", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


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
    return {"status": "ok", "llm_enabled": LLM_ENABLED, "model": LLM_MODEL, "app": "draft"}


@app.get("/api/meta")
def meta() -> dict:
    data = engine.catalog()
    data["demo_id"] = DEMO_ID
    data["llm_enabled"] = LLM_ENABLED
    return data


@app.post("/api/assist/path")
async def assist_path(req: PathIdea) -> dict:
    return await assist.assist_path(req.idea)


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
    decision = engine.new_decision(profile, scenario_id=body.scenario_id)
    save_decision(decision)
    return decision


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


@app.get("/api/decisions/{decision_id}/export", response_class=PlainTextResponse)
def export(decision_id: str) -> str:
    decision = load_decision(decision_id)
    return engine.export_markdown(decision)


if STATIC_DIR.exists() and (STATIC_DIR / "index.html").exists():
    app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
