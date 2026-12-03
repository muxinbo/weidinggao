from __future__ import annotations

import json

import httpx

from .config import GLM_API_KEY, GLM_BASE_URL, GLM_MODEL, LLM_ENABLED, LLM_TIMEOUT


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
    value = " ".join(value.split())
    return value[:limit]


def offline_draft(idea: str) -> dict:
    text = _clip(idea, 200)
    for words, template in TEMPLATES:
        if any(word in text for word in words):
            return {
                **template,
                "source": "offline",
                "note": "本地智能模板：把一句话整理成可编辑的假设。配置 GLM_API_KEY 后，会由模型根据你的原话起草。",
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
        "source": "offline",
        "note": "本地智能模板：把一句话整理成可编辑的假设。配置 GLM_API_KEY 后，会由模型根据你的原话起草。",
    }


async def _glm_draft(idea: str) -> dict | None:
    if not LLM_ENABLED:
        return None

    prompt = (
        "你是《未定稿》的决策排练助手。你不预测未来，也不替用户做决定；"
        "你只把用户的一句模糊想法，整理成一条可验证的假设。"
        "只输出 JSON，不要 markdown，不要解释。字段：label（不超过 20 字）、"
        "thesis（不超过 120 字）、failure（不超过 120 字）、experiment（不超过 120 字）。"
        "不要编造具体统计数据；如果信息不足，就把实验写得更容易执行。"
        f"\n\n用户的想法：{idea}"
    )
    payload = {
        "model": GLM_MODEL,
        "messages": [
            {"role": "system", "content": "你只输出合法 JSON。"},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.6,
    }
    try:
        async with httpx.AsyncClient(timeout=LLM_TIMEOUT) as client:
            response = await client.post(
                f"{GLM_BASE_URL.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {GLM_API_KEY}"},
                json=payload,
            )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"]["content"]
    except Exception:
        return None

    raw = content.strip()
    if raw.startswith("```"):
        raw = raw.strip("`")
        raw = raw[raw.find("{") :]
    try:
        data = json.loads(raw[raw.find("{") : raw.rfind("}") + 1])
    except Exception:
        return None

    fields = {key: str(data.get(key, "")).strip() for key in ("label", "thesis", "failure", "experiment")}
    if len(fields["label"]) < 2 or len(fields["thesis"]) < 6:
        return None
    return {
        "label": _clip(fields["label"], 40),
        "thesis": _clip(fields["thesis"], 240),
        "failure": _clip(fields["failure"], 240),
        "experiment": _clip(fields["experiment"], 240),
        "source": "glm",
        "note": f"由 {GLM_MODEL} 起草。它只是把你的原话整理成假设，仍需要你修改和验证。",
    }


async def assist_path(idea: str) -> dict:
    idea = _clip(idea, 200)
    if LLM_ENABLED:
        drafted = await _glm_draft(idea)
        if drafted:
            return drafted
    return offline_draft(idea)
