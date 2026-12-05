from __future__ import annotations

import asyncio
import json
from typing import Any

import httpx

from .config import GLM_API_KEY, GLM_BASE_URL, GLM_MODEL, LLM_ENABLED, LLM_TIMEOUT


THEATER_SYSTEM = (
    "你是决策剧场里的一个角色。严格依据给定 evidence 回答用户问题。"
    "只输出 JSON：{role, text(不超过120字), claims(数组，必须2-3条), evidence_ids(数组), confidence(0到1)}。"
    "每一条 claim 必须能由 evidence_ids 里的证据直接支持；没有证据支撑时，role 填『未定稿』，confidence 不超过0.3，claims 为空数组。"
    "不要编造任何统计数据、个人经历或证据 ID。"
    "禁止复述用户的问题；text 必须是角色基于证据给出的回答，不是问题本身。"
)


TEMPLATES: list[tuple[tuple[str, ...], dict[str, str]]] = [
    (
        ("工作", "就业", "实习", "求职", "上班", "打工"),
        {
            "label": "先工作一年，再决定",
            "thesis": "去真实岗位做一年，用工资、成长速度和每天的状态，检验自己是否适合这条职业路径。",
            "failure": "被日常事务困住，一年后既没攒下钱，也没想清楚；或者把“先工作”当成逃避选择的借口。",
            "experiment": "投 10 个目标岗位，并跟一位在职校友做一天影子实习，记录真实的一天。",
        },
    ),
    (
        ("考研", "读研", "研究生", "保研", "学术"),
        {
            "label": "先考研，再决定",
            "thesis": "用一年时间系统准备，同时接触真实的研究工作，检验自己是否愿意长期投入这个方向。",
            "failure": "只准备考试、不接触真实研究，考上后才发现不喜欢；或者把读研当成延迟就业。",
            "experiment": "做一套目标院校真题，并找两位在读研究生聊 30 分钟，问他们真实的一天。",
        },
    ),
    (
        ("出国", "留学", "海外", "申请"),
        {
            "label": "先申请，再决定",
            "thesis": "先拿到一个可比较的 offer，把总成本、回报和留在国内的机会放在同一张桌子上。",
            "failure": "把留学当成延迟决定；只看排名，不算清学费、生活费和机会成本。",
            "experiment": "查 3 个目标项目，算清两年总成本，并找一位在读学生聊 30 分钟。",
        },
    ),
    (
        ("创业", "项目", "产品", "做自己的"),
        {
            "label": "先做一个最小项目",
            "thesis": "用 4 周做一个能被别人使用的最小项目，用真实反馈检验自己是否愿意持续做这件事。",
            "failure": "只做 PPT 和设想，不接触用户；或者把“创业”当成逃避找工作的标签。",
            "experiment": "4 周内做出可演示版本，找 5 个目标用户试用，记录他们真正卡住的地方。",
        },
    ),
    (
        ("考公", "编制", "公务员", "体制"),
        {
            "label": "先备考，再决定",
            "thesis": "用 8 周认真备考，同时了解真实岗位的日常工作，检验自己是否接受这种节奏。",
            "failure": "把“稳定”当成唯一标准，忽略岗位内容和城市；或者只备考、不了解真实工作。",
            "experiment": "做一套真题，并找一位在职人员聊一个完整的工作日。",
        },
    ),
]


def _clip(value: str, limit: int) -> str:
    value = " ".join(str(value or "").split())
    return value[:limit]


def _parse_json(content: str) -> dict[str, Any] | None:
    raw = (content or "").strip()
    if raw.startswith("```"):
        raw = raw.strip("`")
    start, end = raw.find("{"), raw.rfind("}")
    if start < 0 or end <= start:
        return None
    try:
        data = json.loads(raw[start : end + 1])
        return data if isinstance(data, dict) else None
    except json.JSONDecodeError:
        return None


async def _post_json(system: str, user: str, max_tokens: int = 600) -> dict[str, Any] | None:
    """Single JSON-mode GLM call with 429 backoff and explicit logging."""
    if not LLM_ENABLED:
        return None

    payload: dict[str, Any] = {
        "model": GLM_MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": 0.4,
        "max_tokens": max_tokens,
    }
    # GLM-4-Flash supports JSON mode; if a deployment rejects it, retry without it.
    payload["response_format"] = {"type": "json_object"}

    for attempt, backoff in enumerate((1, 2, 4)):
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(LLM_TIMEOUT)) as client:
                response = await client.post(
                    f"{GLM_BASE_URL.rstrip('/')}/chat/completions",
                    headers={"Authorization": f"Bearer {GLM_API_KEY}"},
                    json=payload,
                )
                if response.status_code == 429:
                    await asyncio.sleep(backoff)
                    continue
                if response.status_code == 400 and "response_format" in payload:
                    payload.pop("response_format", None)
                    continue
                response.raise_for_status()
                content = response.json()["choices"][0]["message"]["content"]
                parsed = _parse_json(content)
                if parsed is not None:
                    return parsed
        except (httpx.HTTPError, json.JSONDecodeError, KeyError, IndexError) as exc:
            if attempt == 2:
                print(f"[assist] GLM failed after 3 attempts: {exc}")
            await asyncio.sleep(backoff)
    return None


def offline_draft(idea: str, evidence_pack: list[dict] | None = None) -> dict[str, Any]:
    text = _clip(idea, 200)
    evidence_ids = [str(e.get("id")) for e in (evidence_pack or []) if e.get("id")][:3]
    for words, template in TEMPLATES:
        if any(word in text for word in words):
            return {
                **template,
                "evidence_ids": evidence_ids,
                "confidence": 0.35,
                "source": "offline",
                "note": "本地结构化模板：把一句话整理成可编辑的假设。配置 GLM_API_KEY 后，会由模型根据你的原话与证据起草。",
            }

    label = _clip(text, 18) or "先做一个两周实验"
    return {
        "label": label,
        "thesis": _clip(
            f"先用两周把「{text or '这个念头'}」变成一个可以验证的小实验，再决定要不要投入更多。",
            240,
        ),
        "failure": "只停留在想象和搜索里，没有真实反馈；时间被日常事务稀释，最后又回到原点。",
        "experiment": "找一位做过这件事的人聊 30 分钟，并在两周内做一个最小尝试，记录真实感受。",
        "evidence_ids": evidence_ids,
        "confidence": 0.3,
        "source": "offline",
        "note": "本地结构化模板：把一句话整理成可编辑的假设。配置 GLM_API_KEY 后，会由模型根据你的原话与证据起草。",
    }


async def _glm_draft(idea: str, evidence_pack: list[dict] | None = None) -> dict[str, Any] | None:
    system = (
        "你是《未定稿》的决策排练助手。只输出合法 JSON，不要 markdown。"
        "字段：label(不超过20字)、thesis(不超过120字)、failure(不超过120字)、experiment(不超过120字)、"
        "evidence_ids(数组)、confidence(0到1)。"
        "不得编造统计数据或个人经历；每条判断尽量引用给定证据 ID；没有证据就置空并降低 confidence；"
        "experiment 必须是两周内可完成的具体动作。"
    )
    user = (
        f"用户的想法：{idea}\n\n"
        f"可用证据：\n{json.dumps(evidence_pack or [], ensure_ascii=False)}"
    )
    data = await _post_json(system, user, max_tokens=700)
    if not data or len(str(data.get("label", ""))) < 2:
        return None

    fields = {key: _clip(data.get(key, ""), 240) for key in ("label", "thesis", "failure", "experiment")}
    if len(fields["label"]) < 2 or len(fields["thesis"]) < 6:
        return None
    try:
        confidence = max(0.0, min(1.0, float(data.get("confidence", 0.5))))
    except (TypeError, ValueError):
        confidence = 0.5
    evidence_ids = [str(x) for x in data.get("evidence_ids", []) if isinstance(x, (str, int))][:5]
    allowed_ids = {str(e.get("id")) for e in (evidence_pack or []) if e.get("id")}
    evidence_ids = [i for i in evidence_ids if i in allowed_ids]
    if not evidence_ids:
        confidence = min(confidence, 0.4)
    return {
        **fields,
        "evidence_ids": evidence_ids,
        "confidence": confidence,
        "source": "glm",
        "note": f"由 {GLM_MODEL} 起草，仍需你修改和验证。",
    }


async def assist_path(idea: str, evidence_pack: list[dict] | None = None) -> dict[str, Any]:
    idea = _clip(idea, 200)
    if LLM_ENABLED:
        drafted = await _glm_draft(idea, evidence_pack)
        if drafted:
            return drafted
    return offline_draft(idea, evidence_pack)


def _offline_theater(pack: dict[str, Any]) -> dict[str, Any]:
    question = _clip(pack.get("question", ""), 120)
    return {
        "role": "未定稿",
        "text": (
            "当前未配置模型，无法生成新的角色回答。"
            "你可以先点开已有台词看证据，或把这个问题变成一个两周内能完成的实验。"
            f"（你的问题：{question}）"
        ),
        "claims": [],
        "evidence_ids": [],
        "confidence": 0.0,
        "source": "offline",
        "note": "离线降级：不编造回答。",
    }


def is_echo_answer(text: str, question: str) -> bool:
    """A model answer that merely repeats the question is not an answer."""
    t = _clip(text, 240).strip()
    q = " ".join(str(question or "").split())
    if not t:
        return True
    if not q:
        return False
    return q in t or (len(t) >= 6 and t in q)


def apply_evidence_guard(data: dict[str, Any], pack: dict[str, Any]) -> dict[str, Any]:
    """Evidence guard used by both sync and streaming answer paths."""
    if is_echo_answer(str(data.get("text", "")), str(pack.get("question", ""))):
        data = {}
    try:
        confidence = max(0.0, min(1.0, float(data.get("confidence", 0.3))))
    except (TypeError, ValueError):
        confidence = 0.3
    claims = [str(x) for x in data.get("claims", []) if isinstance(x, (str, int))][:5]
    evidence_ids = [str(x) for x in data.get("evidence_ids", []) if isinstance(x, (str, int))][:5]
    role = _clip(data.get("role", "未定稿"), 24) or "未定稿"

    allowed_ids = {str(e.get("id")) for e in (pack.get("evidence") or []) if e.get("id")}
    evidence_ids = [i for i in evidence_ids if i in allowed_ids]
    if not evidence_ids or not claims:
        role = "未定稿"
        confidence = min(confidence, 0.3)
        claims = []
    else:
        confidence = min(confidence, 0.9)

    return {
        "role": role,
        "text": _clip(data.get("text", ""), 240)
        or "这个问题现在还没有证据能回答。先去做一次两周实验，带着真实反馈回来改这一页。",
        "claims": claims,
        "evidence_ids": evidence_ids,
        "confidence": confidence,
        "source": "glm",
        "note": f"由 {GLM_MODEL} 依据证据包生成；证据约束由服务端强制校验。",
    }


async def repair_claims(data: dict[str, Any], pack: dict[str, Any]) -> dict[str, Any]:
    """One cheap repair pass when the model found evidence but forgot claims.

    This does not relax the guard: if the repair still cannot produce
    evidence-backed claims, the normal downgrade applies.
    """
    if not LLM_ENABLED or data.get("claims"):
        return data
    evidence_ids = [str(x) for x in data.get("evidence_ids", []) if isinstance(x, (str, int))]
    if not evidence_ids:
        return data
    evidence = pack.get("evidence") or []
    compact = [
        {"id": e.get("id"), "claim": e.get("claim", ""), "source": e.get("source", "")}
        for e in evidence[:12]
        if e.get("id")
    ]
    if not compact:
        return data
    system = (
        "你是证据校验器。只输出 JSON：{\"claims\": [\"...\"]}。"
        "每条 claim 必须能由给定 evidence 的 claim 直接支持；不要新增事实；"
        "如果证据不足以形成 1 条可核验主张，返回 {\"claims\": []}。"
    )
    user = json.dumps(
        {"answer": data.get("text", ""), "evidence": compact},
        ensure_ascii=False,
    )
    repaired = await _post_json(system, user, max_tokens=300)
    claims = [
        str(x).strip()
        for x in (repaired or {}).get("claims", [])
        if isinstance(x, (str, int)) and str(x).strip()
    ][:3]
    if not claims:
        return data
    try:
        confidence = min(float(data.get("confidence", 0.5)), 0.65)
    except (TypeError, ValueError):
        confidence = 0.5
    return {**data, "claims": claims, "confidence": confidence}


async def theater_answer(pack: dict[str, Any]) -> dict[str, Any]:
    if not LLM_ENABLED:
        return _offline_theater(pack)

    system = THEATER_SYSTEM
    compact = [
        {"id": e.get("id"), "claim": e.get("claim", ""), "source": e.get("source", "")}
        for e in (pack.get("evidence") or [])[:12]
        if e.get("id")
    ]
    data = await _post_json(system, json.dumps({**pack, "evidence": compact}, ensure_ascii=False), max_tokens=500)
    if not data or not _clip(data.get("text", ""), 200):
        return {
            **_offline_theater(pack),
            "text": "模型暂时没有返回可用回答。你可以点开已有台词看证据，或稍后重试；我们不会用编造的话填空。",
            "note": "模型调用失败，已降级。",
        }

    data = await repair_claims(data, pack)
    return apply_evidence_guard(data, pack)


def _offline_options(title: str, context: str) -> list[dict[str, Any]]:
    short = _clip(title, 24) or "这个决定"
    return [
        {
            "label": "先做两周实验",
            "thesis": f"不急着为「{short}」下结论，先用两周做一个小实验，换取真实反馈。",
            "tradeoffs": ["会慢两周", "实验可能失败，但失败也是信息"],
        },
        {
            "label": "先走最稳的那条",
            "thesis": f"先选择「{short}」里风险最低、可逆性最高的那条，保留调整空间。",
            "tradeoffs": ["可能错过窗口", "稳定不等于适合"],
        },
        {
            "label": "先走最想要的那条",
            "thesis": f"先按「{short}」里最想要的方向走三个月，用真实体验检验热情能否持续。",
            "tradeoffs": ["机会成本更高", "需要提前准备退路"],
        },
        {
            "label": "先找三个人聊",
            "thesis": f"先找三位真实经历过「{short}」的人聊 30 分钟，把想象换成具体信息。",
            "tradeoffs": ["样本仍然很小", "别人的路不能直接复制"],
        },
    ]


async def generate_options(title: str, context: str) -> list[dict[str, Any]]:
    """Return four candidate paths for a user-written decision."""
    title = _clip(title, 80)
    context = _clip(context, 500)
    if LLM_ENABLED:
        system = (
            "你是《未定稿》的分支架构师。只输出 JSON：{\"options\":[{\"label\",\"thesis\",\"tradeoffs\":[..]}]}。"
            "必须给出恰好4条不同路径；每条 label 不超过20字，thesis 不超过120字，tradeoffs 2条。"
            "tradeoffs 只写代价 / 失去的东西 / 风险，禁止写好处；每条必须是负面取舍。"
            "不要编造统计数字；路径要具体、可执行、彼此有真实取舍。"
        )
        data = await _post_json(
            system,
            f"决策标题：{title}\n背景：{context}",
            max_tokens=900,
        )
        raw = data.get("options") if data else None
        if isinstance(raw, list) and len(raw) == 4:
            options = []
            for item in raw:
                if not isinstance(item, dict):
                    continue
                label = _clip(item.get("label", ""), 40)
                thesis = _clip(item.get("thesis", ""), 240)
                tradeoffs = [_clip(x, 120) for x in item.get("tradeoffs", []) if str(x).strip()][:3]
                if len(label) >= 2 and len(thesis) >= 6:
                    options.append({"label": label, "thesis": thesis, "tradeoffs": tradeoffs})
            if len(options) == 4:
                return options
    return _offline_options(title, context)


async def explain_letter(decision: dict[str, Any]) -> dict[str, Any]:
    """A short letter to the future self, grounded in the current decision."""
    scenario = decision.get("scenario", {})
    profile = decision.get("profile", {})
    state = decision.get("state", {})
    chosen = state.get("chosen_option")
    chosen_label = next(
        (o.get("label") for o in scenario.get("options", []) if o.get("id") == chosen),
        "还没有落笔",
    )
    summary = {
        "name": profile.get("name"),
        "school": profile.get("school"),
        "major": profile.get("major"),
        "title": scenario.get("title"),
        "chosen": chosen_label,
        "quality": (state.get("quality") or {}).get("overall"),
        "experiments_done": len([e for e in state.get("experiments", []) if e.get("status") == "done"]),
    }
    if LLM_ENABLED:
        system = (
            "你是《未定稿》的写信人。只输出 JSON：{\"letter\":\"...\"}。"
            "写一封 180-220 字、给‘未来的你’的信；必须基于给定决策稿，不预测结果，不替用户决定，"
            "要提到一个还没验证的假设和一个两周内能做的实验。不要编造统计数字。"
        )
        data = await _post_json(system, json.dumps(summary, ensure_ascii=False), max_tokens=500)
        if data and _clip(data.get("letter", ""), 800):
            return {
                "letter": _clip(data.get("letter", ""), 800),
                "source": "glm",
                "note": f"由 {GLM_MODEL} 根据当前决策稿生成。",
            }

    letter = (
        f"{summary['name'] or '你'}：\n\n"
        f"关于「{summary['title'] or '这个决定'}」，你现在还没有把答案写死。"
        f"你目前倾向于「{chosen_label}」，但这只是一份尚未定稿的稿子。"
        "请记得：真正要验证的不是‘哪条路一定对’，而是你最担心的那个假设。"
        "去做一个两周内能完成的小实验，带着真实反馈回来改这一页。"
        "你不需要一次选对，你只需要让下一次修改更有依据。"
    )
    return {"letter": letter, "source": "offline", "note": "未配置模型时的本地信件模板。"}
