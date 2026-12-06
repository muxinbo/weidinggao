import copy
import hashlib
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .config import DATA_DIR

SCENARIO_FILES = {
    "major_transfer": DATA_DIR / "scenario_major_transfer.json",
    "postgrad_job": DATA_DIR / "scenario_postgrad_job.json",
}
DEFAULT_SCENARIO_ID = "major_transfer"


def now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _snapshot(decision: dict[str, Any]) -> dict[str, Any]:
    """Structured snapshot of one revision; no timestamps, so hashes are reproducible."""
    state = decision["state"]
    return {
        "version": decision.get("version", ""),
        "fit_scores": dict(state.get("fit_scores", {})),
        "chosen": state.get("chosen_option"),
        "confidence": {
            a["id"]: round(float(a.get("confidence", 0)), 4)
            for a in state.get("assumptions", [])
        },
        "journal_len": len(state.get("journal", [])),
    }


def append_hash(decision: dict[str, Any]) -> dict[str, Any]:
    """Append a tamper-evident revision node after every decision mutation."""
    state = decision["state"]
    chain = state.setdefault("hash_chain", [])
    prev = chain[-1]["hash"] if chain else "genesis"
    snap = _snapshot(decision)
    raw = json.dumps({**snap, "prev": prev}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    node = {
        "hash": hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16],
        "prev": prev,
        "version": decision.get("version", ""),
        "snapshot": snap,
    }
    chain.append(node)
    return decision


def verify_chain(decision: dict[str, Any]) -> dict[str, Any]:
    """Recompute every node and compare the latest snapshot with current state."""
    chain = decision["state"].get("hash_chain", [])
    if not chain:
        return {"valid": False, "revisions": 0, "reason": "no chain"}
    prev = "genesis"
    for i, node in enumerate(chain):
        if node.get("prev") != prev:
            return {"valid": False, "revisions": len(chain), "reason": f"prev mismatch at {i}"}
        raw = json.dumps(
            {**node.get("snapshot", {}), "prev": prev},
            ensure_ascii=False,
            sort_keys=True,
            separators=(",", ":"),
        )
        expected = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]
        if expected != node.get("hash"):
            return {"valid": False, "revisions": len(chain), "reason": f"hash mismatch at {i}"}
        prev = node["hash"]
    if chain[-1].get("snapshot") != _snapshot(decision):
        return {"valid": False, "revisions": len(chain), "reason": "state mismatch with latest snapshot"}
    return {"valid": True, "revisions": len(chain), "chain": chain}


def load_scenario(path: Path) -> dict[str, Any]:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


SCENARIOS = {key: load_scenario(path) for key, path in SCENARIO_FILES.items() if path.exists()}
SCENARIO = SCENARIOS[DEFAULT_SCENARIO_ID]

DEFAULT_VALUES = {v["key"]: float(v["weight"]) for v in SCENARIO["values"]}


def get_scenario(scenario_id: str | None = None) -> dict[str, Any]:
    return SCENARIOS.get(scenario_id or DEFAULT_SCENARIO_ID, SCENARIO)


def _scenario_brief(scenario: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": scenario["id"],
        "title": scenario["title"],
        "subtitle": scenario["subtitle"],
        "persona": scenario["persona"],
        "option_count": len(scenario["options"]),
        "evidence_count": len(scenario["evidence"]),
        "experiment_count": len(scenario["experiments"]),
    }


def catalog() -> dict[str, Any]:
    return {
        "scenario_id": SCENARIO["id"],
        "title": SCENARIO["title"],
        "subtitle": SCENARIO["subtitle"],
        "deadline": SCENARIO["deadline"],
        "deadline_label": SCENARIO["deadline_label"],
        "reversibility": SCENARIO["reversibility"],
        "reversibility_label": SCENARIO["reversibility_label"],
        "persona": SCENARIO["persona"],
        "scenarios": [_scenario_brief(s) for s in SCENARIOS.values()],
        "options": [
            {
                "id": o["id"],
                "label": o["label"],
                "short": o["short"],
                "tagline": o["tagline"],
                "color": o["color"],
            }
            for o in SCENARIO["options"]
        ],
        "assumption_count": len(SCENARIO["assumptions"]),
        "evidence_count": len(SCENARIO["evidence"]),
        "experiment_count": len(SCENARIO["experiments"]),
        "stakeholder_count": len(SCENARIO["stakeholders"]),
    }


def demo_profile() -> dict[str, Any]:
    return copy.deepcopy(SCENARIO["persona"])


def _profile_values(profile: dict[str, Any] | None) -> dict[str, float]:
    raw = (profile or {}).get("values") or {}
    values: dict[str, float] = {}
    for key, fallback in DEFAULT_VALUES.items():
        try:
            values[key] = max(0.0, min(1.0, float(raw.get(key, fallback))))
        except (TypeError, ValueError):
            values[key] = fallback
    return values


def fit_score(profile: dict[str, Any] | None, option: dict[str, Any]) -> int:
    values = _profile_values(profile)
    total = sum(values.values()) or 1.0
    weighted = sum(values[k] * float(option.get("value_fit", {}).get(k, 0.5)) for k in values)
    return round(weighted / total * 100)


def clarity(decision: dict[str, Any]) -> dict[str, Any]:
    state = decision["state"]
    scenario = decision["scenario"]
    tested = sum(1 for a in state["assumptions"] if a.get("status") != "open")
    total_a = len(state["assumptions"]) or 1
    done = sum(1 for e in state["experiments"] if e.get("status") == "done")
    total_e = len(state["experiments"]) or 1
    evidence_count = len(scenario.get("evidence", []))
    failure_ready = sum(1 for o in scenario["options"] if o.get("failure_modes"))
    option_count = len(scenario["options"]) or 1
    parts = {
        "assumption": round(30 * tested / total_a),
        "experiment": round(30 * done / total_e),
        "evidence": round(15 * min(evidence_count / 12, 1)),
        "failure": round(15 * failure_ready / option_count),
        "choice": 10 if state.get("chosen_option") else 0,
    }
    return {
        "score": sum(parts.values()),
        "parts": parts,
        "tested": tested,
        "done": done,
        "total_assumptions": total_a,
        "total_experiments": total_e,
    }


QUALITY_ADVICE = {
    "framing": "先给一个选项落笔，让判断有个锚点。",
    "evidence": "去选项时间线里把证据读一遍，让结论有据可依。",
    "assumptions": "挑一条最关键的假设，去实验场验证它。",
    "experiments": "先去实验场完成一个低成本实验。",
    "alternatives": "去平行剧场多演两条路，别只看一个选项。",
    "failure": "去退路分支看一次失败模式，给自己留条后路。",
}


def quality(decision: dict[str, Any]) -> dict[str, Any]:
    state = decision["state"]
    scenario = decision["scenario"]
    chosen = state.get("chosen_option")
    explored = state.get("explored_options") or []
    tested = sum(1 for a in state["assumptions"] if a.get("status") != "open")
    total_a = len(state["assumptions"]) or 1
    done = sum(1 for e in state["experiments"] if e.get("status") == "done")
    total_e = len(state["experiments"]) or 1
    option_count = len(scenario["options"]) or 1
    evidence_total = len(scenario.get("evidence", [])) or 1

    framing = 100 if chosen else 55
    if chosen:
        option = _option(decision, chosen) or {}
        evidence_ids = {
            eid
            for node in option.get("timeline", [])
            for eid in node.get("evidence", [])
        }
        evidence = min(100, round(len(evidence_ids) / evidence_total * 100))
    else:
        evidence = 40

    assumptions = round(tested / total_a * 100)
    experiments = round(done / total_e * 100)
    alternatives = min(100, round(len(explored) / option_count * 100))
    if chosen and len(explored) >= 2:
        alternatives = max(alternatives, 60)
    failure = 100 if state.get("failure_reviewed") else (50 if chosen else 30)

    dims = {
        "framing": framing,
        "evidence": evidence,
        "assumptions": assumptions,
        "experiments": experiments,
        "alternatives": alternatives,
        "failure": failure,
    }
    overall = int(sum(dims.values()) / len(dims) + 0.5)
    lowest = min(dims, key=dims.get)
    return {**dims, "overall": overall, "advice": QUALITY_ADVICE[lowest]}


def new_decision(
    profile: dict[str, Any] | None = None,
    decision_id: str | None = None,
    scenario_id: str | None = None,
    custom_scenario: dict[str, Any] | None = None,
) -> dict[str, Any]:
    profile = copy.deepcopy(profile) if profile else demo_profile()
    scenario = copy.deepcopy(custom_scenario) if custom_scenario else copy.deepcopy(get_scenario(scenario_id))
    now = now_iso()
    decision = {
        "id": decision_id or ("dec_" + uuid.uuid4().hex[:12]),
        "version": "v0.1",
        "scenario_id": scenario["id"],
        "profile": profile,
        "scenario": scenario,
        "state": {
            "assumptions": [
                {"id": a["id"], "confidence": a["confidence"], "status": "open"}
                for a in scenario["assumptions"]
            ],
            "experiments": [
                {"id": e["id"], "status": "todo", "completed_at": None, "note": "", "result": None}
                for e in scenario["experiments"]
            ],
            "chosen_option": None,
            "explored_options": [],
            "failure_reviewed": False,
            "journal": [],
        },
        "created_at": now,
        "updated_at": now,
    }
    decision["state"]["fit_scores"] = {o["id"]: fit_score(profile, o) for o in scenario["options"]}
    decision["state"]["clarity"] = clarity(decision)
    decision["state"]["quality"] = quality(decision)
    decision["state"]["journal"].append(
        {
            "id": "j_" + uuid.uuid4().hex[:10],
            "kind": "created",
            "title": "决策稿 v0.1 建立",
            "body": f"你把「{scenario['title']}」放上了桌面。现在，先看清假设，再决定下一步。",
            "payload": {},
            "created_at": now,
        }
    )
    return append_hash(decision)


def _option(decision: dict[str, Any], option_id: str) -> dict[str, Any] | None:
    for option in decision["scenario"]["options"]:
        if option["id"] == option_id:
            return option
    return None


def _evidence_map(decision: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {e["id"]: e for e in decision["scenario"]["evidence"]}


def _assumption_map(decision: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {a["id"]: a for a in decision["scenario"]["assumptions"]}


def _state_assumption(decision: dict[str, Any], assumption_id: str) -> dict[str, Any] | None:
    for item in decision["state"]["assumptions"]:
        if item["id"] == assumption_id:
            return item
    return None


def theater(decision: dict[str, Any], option_id: str) -> dict[str, Any]:
    option = _option(decision, option_id)
    if not option:
        raise ValueError("unknown option")
    explored = decision["state"].setdefault("explored_options", [])
    if option_id not in explored:
        explored.append(option_id)
    evidence = _evidence_map(decision)
    stakeholders = {s["id"]: s for s in decision["scenario"]["stakeholders"]}
    result = []
    for sid in option["stakeholder_ids"]:
        s = copy.deepcopy(stakeholders[sid])
        for st in s["statements"]:
            st["evidence_detail"] = [evidence[eid] for eid in st.get("evidence", []) if eid in evidence]
            st["simulated"] = True
        result.append(s)
    return {
        "option": {
            "id": option["id"],
            "label": option["label"],
            "short": option["short"],
            "thesis": option["thesis"],
        },
        "stakeholders": result,
    }


def failure(decision: dict[str, Any], option_id: str) -> dict[str, Any]:
    option = _option(decision, option_id)
    if not option:
        raise ValueError("unknown option")
    decision["state"]["failure_reviewed"] = True
    return {
        "option": {"id": option["id"], "label": option["label"]},
        "failure_modes": copy.deepcopy(option["failure_modes"]),
    }


def experiments(decision: dict[str, Any], option_id: str | None = None) -> list[dict[str, Any]]:
    state = {e["id"]: e for e in decision["state"]["experiments"]}
    assumption_map = _assumption_map(decision)
    allowed = None
    if option_id:
        option = _option(decision, option_id)
        if not option:
            raise ValueError("unknown option")
        allowed = set(option["experiment_ids"])
    out = []
    for exp in decision["scenario"]["experiments"]:
        if allowed is not None and exp["id"] not in allowed:
            continue
        item = copy.deepcopy(exp)
        item["state"] = copy.deepcopy(state.get(exp["id"], {"status": "todo"}))
        item["tests_detail"] = [
            {
                "id": aid,
                "text": assumption_map[aid]["text"],
                "confidence": (_state_assumption(decision, aid) or {}).get("confidence", assumption_map[aid]["confidence"]),
            }
            for aid in exp["tests"]
            if aid in assumption_map
        ]
        out.append(item)
    return out


def complete_experiment(
    decision: dict[str, Any], exp_id: str, result: str, note: str = ""
) -> dict[str, Any]:
    if result not in {"confirmed", "refuted", "partial"}:
        raise ValueError("result must be confirmed/refuted/partial")
    exp_meta = next((e for e in decision["scenario"]["experiments"] if e["id"] == exp_id), None)
    if not exp_meta:
        raise ValueError("unknown experiment")
    state_exp = next((e for e in decision["state"]["experiments"] if e["id"] == exp_id), None)
    if not state_exp:
        raise ValueError("experiment state missing")
    state_exp["status"] = "done"
    state_exp["result"] = result
    state_exp["note"] = note
    state_exp["completed_at"] = now_iso()

    delta = {"confirmed": 0.15, "refuted": -0.2, "partial": 0.05}[result]
    changes = []
    for aid in exp_meta["tests"]:
        item = _state_assumption(decision, aid)
        if not item:
            continue
        before = float(item["confidence"])
        after = max(0.05, min(0.95, round(before + delta, 2)))
        item["confidence"] = after
        item["status"] = "confirmed" if result == "confirmed" else "refuted" if result == "refuted" else "partial"
        changes.append({"id": aid, "before": before, "after": after})

    decision["version"] = _bump_version(decision["version"])
    decision["updated_at"] = now_iso()
    label = {"confirmed": "支持了假设", "refuted": "推翻了假设", "partial": "部分修正了假设"}[result]
    body = f"你完成了「{exp_meta['title']}」，{label}。" + (f" 记录：{note}" if note else "")
    entry = {
        "id": "j_" + uuid.uuid4().hex[:10],
        "kind": "experiment",
        "title": f"实验完成：{exp_meta['title']}",
        "body": body,
        "payload": {"experiment_id": exp_id, "result": result, "changes": changes},
        "created_at": now_iso(),
    }
    decision["state"]["journal"].append(entry)
    decision["state"]["clarity"] = clarity(decision)
    decision["state"]["quality"] = quality(decision)
    return append_hash(decision)


def choose(decision: dict[str, Any], option_id: str) -> dict[str, Any]:
    option = _option(decision, option_id)
    if not option:
        raise ValueError("unknown option")
    decision["state"]["chosen_option"] = option_id
    decision["version"] = _bump_version(decision["version"])
    decision["updated_at"] = now_iso()
    decision["state"]["journal"].append(
        {
            "id": "j_" + uuid.uuid4().hex[:10],
            "kind": "choose",
            "title": f"你选择了：{option['label']}",
            "body": "这不是终稿。下一版，等你带着实验结果回来。",
            "payload": {"option_id": option_id},
            "created_at": now_iso(),
        }
    )
    decision["state"]["clarity"] = clarity(decision)
    decision["state"]["quality"] = quality(decision)
    return append_hash(decision)


def _bump_version(version: str) -> str:
    try:
        num = int(version.lstrip("v").split(".")[1])
    except Exception:
        return "v0.2"
    return f"v0.{num + 1}"


CUSTOM_LABELS = ["第五", "第六"]


def add_custom_option(
    decision: dict[str, Any],
    label: str,
    thesis: str,
    failure: str,
    experiment: str,
) -> dict[str, Any]:
    """Append a user-written path as a first-class, evidence-bound option."""
    scenario = decision["scenario"]
    state = decision["state"]
    custom_count = sum(1 for o in scenario["options"] if o["id"].startswith("custom_"))
    if custom_count >= 2:
        raise ValueError("最多只能写两条自定义路径")
    label = (label or "").strip()
    thesis = (thesis or "").strip()
    failure = (failure or "").strip()
    experiment = (experiment or "").strip()
    if not all((label, thesis, failure, experiment)):
        raise ValueError("四个字段都需要填写")

    suffix = uuid.uuid4().hex[:6]
    oid = f"custom_{suffix}"
    eid = f"ev_custom_{suffix}"
    aid = f"a_custom_{suffix}"
    xid = f"exp_custom_{suffix}"
    sid = f"sh_custom_{suffix}"
    now = now_iso()

    scenario["evidence"].append(
        {
            "id": eid,
            "claim": thesis,
            "source": "你写下的假设（未验证）",
            "date": now[:10],
            "confidence": 0.4,
            "scope": "个人判断",
            "kind": "假设",
        }
    )
    scenario["assumptions"].append(
        {
            "id": aid,
            "text": thesis,
            "confidence": 0.5,
            "falsifier": failure,
            "category": "custom",
        }
    )
    state["assumptions"].append({"id": aid, "confidence": 0.5, "status": "open"})
    scenario["experiments"].append(
        {
            "id": xid,
            "title": f"验证：{label}",
            "action": experiment,
            "cost": "2 周",
            "signal": "实验结果能否支持或推翻这条自定义路径",
            "deadline": "两周内",
            "tests": [aid],
            "icon": "🧪",
        }
    )
    state["experiments"].append(
        {
            "id": xid,
            "status": "todo",
            "completed_at": None,
            "note": "",
            "result": None,
        }
    )
    scenario["stakeholders"].append(
        {
            "id": sid,
            "role": "未来的你",
            "name": "你写下的这条路",
            "emoji": "🪞",
            "color": "#B08D57",
            "stance": "这是你写下的假设，不是结论。",
            "statements": [
                {
                    "text": f"如果你选「{label}」，你真正想要的是：{thesis}",
                    "claim": thesis,
                    "evidence": [eid],
                    "confidence": 0.4,
                    "label": "你的假设",
                },
                {
                    "text": f"它最可能失败的地方是：{failure}",
                    "claim": "失败模式",
                    "evidence": [],
                    "confidence": 0.5,
                    "label": "你的假设",
                },
                {
                    "text": f"先用一个两周实验验证：{experiment}",
                    "claim": "下一步",
                    "evidence": [],
                    "confidence": 0.5,
                    "label": "你的实验",
                },
            ],
        }
    )

    dimension_keys = [d.get("key") for d in scenario.get("dimensions", []) if d.get("key")]
    if not dimension_keys:
        dimension_keys = ["gpa_risk", "skill_gain", "money_cost", "stress", "option_value"]

    option = {
        "id": oid,
        "label": label,
        "short": (label.split("，")[0].split(",")[0].strip() or label)[:10],
        "tagline": thesis,
        "thesis": thesis,
        "color": "#B08D57",
        "value_fit": {key: 0.5 for key in DEFAULT_VALUES},
        "timeline": [
            {
                "period": "现在",
                "title": "写进档案",
                "detail": "这条路由你定义；先把它当作假设，而不是结论。",
                "risk": "可能只是逃避",
                "evidence": [eid],
            },
            {
                "period": "两周",
                "title": "最小实验",
                "detail": experiment,
                "risk": "实验设计太大，无法完成",
                "evidence": [eid],
            },
            {
                "period": "三个月",
                "title": "第一次校准",
                "detail": "根据实验结果，修正或放弃这条假设。",
                "risk": "结果模糊，无法判断",
                "evidence": [],
            },
            {
                "period": "一年",
                "title": "再决定",
                "detail": "带着真实信息，回到驾驶舱重写版本。",
                "risk": "路径依赖",
                "evidence": [],
            },
        ],
        "costs": {key: 0.5 for key in dimension_keys},
        "gains": [thesis],
        "tradeoffs": ["这条路的代价尚未被证据校准", "可能错过其他路径的时间窗口"],
        "failure_modes": [
            {
                "trigger": failure,
                "fallback": "先用两周实验降低不确定性；如果实验推翻假设，回到四条主路径。",
            }
        ],
        "experiment_ids": [xid],
        "stakeholder_ids": [sid],
    }
    scenario["options"].append(option)
    state.setdefault("fit_scores", {})[oid] = fit_score(decision["profile"], option)
    decision["version"] = _bump_version(decision["version"])
    decision["updated_at"] = now
    state["journal"].append(
        {
            "id": "j_" + uuid.uuid4().hex[:10],
            "kind": "custom",
            "title": f"你写下了{CUSTOM_LABELS[custom_count]}条：{label}",
            "body": "它不是结论，是一个待验证的假设。先用一个两周实验，看看它值不值得继续。",
            "payload": {"option_id": oid},
            "created_at": now,
        }
    )
    state["clarity"] = clarity(decision)
    state["quality"] = quality(decision)
    return append_hash(decision)


def export_markdown(decision: dict[str, Any]) -> str:
    s = decision["scenario"]
    p = decision["profile"]
    state = decision["state"]
    assumption_map = _assumption_map(decision)
    lines = [
        f"# 决策稿 · {s['title']}",
        "",
        f"- 版本：{decision['version']}",
        f"- 决策人：{p.get('name','')} · {p.get('school','')} · {p.get('major','')} · {p.get('year','')}",
        f"- 截止：{s['deadline']}（{s['deadline_label']}）",
        f"- 可逆性：{s['reversibility_label']}",
        "",
        "## 选项",
    ]
    for o in s["options"]:
        lines.append(f"### {o['label']}")
        lines.append(o["thesis"])
        lines.append("")
        for t in o["timeline"]:
            lines.append(f"- **{t['period']}**：{t['title']} —— {t['detail']}（风险：{t['risk']}）")
        lines.append("")
    lines.append("## 假设")
    for a in s["assumptions"]:
        st = _state_assumption(decision, a["id"]) or {}
        lines.append(
            f"- **{a['text']}** 置信度 {st.get('confidence', a['confidence'])}；推翻条件：{a['falsifier']}"
        )
    lines.append("")
    lines.append("## 实验")
    for e in s["experiments"]:
        st = next((x for x in state["experiments"] if x["id"] == e["id"]), {})
        lines.append(f"- [{'x' if st.get('status') == 'done' else ' '}] {e['title']}（{e['cost']}，截止 {e['deadline']}）")
    lines.append("")
    q = state.get("quality") or quality(decision)
    lines.append("## 决策质量（6 维）")
    lines.append(f"- 综合：{q['overall']}/100")
    lines.append(f"- 问题框定：{q['framing']}")
    lines.append(f"- 证据支撑：{q['evidence']}")
    lines.append(f"- 假设校准：{q['assumptions']}")
    lines.append(f"- 实验验证：{q['experiments']}")
    lines.append(f"- 选项探索：{q['alternatives']}")
    lines.append(f"- 退路准备：{q['failure']}")
    lines.append("> 这不是对你人的评分，是这份稿子的证据密度。")
    lines.append(f"建议：{q['advice']}")
    lines.append("")
    chosen = state.get("chosen_option")
    if chosen:
        opt = _option(decision, chosen)
        lines.append(f"## 当前选择\n\n**{opt['label'] if opt else chosen}**")
    lines.append("")
    lines.append("## 决策日志")
    for j in state["journal"]:
        lines.append(f"- {j['created_at']} · {j['title']}：{j['body']}")
    lines.append("")
    lines.append("> 未定稿。大学没有彩排，但你可以先演一遍。")
    return "\n".join(lines)
