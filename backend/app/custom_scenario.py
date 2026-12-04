"""Build a rehearsal scenario from a user-written decision.

This module deliberately does not invent external facts. The evidence cards it
creates are either the user's own input or statements about the rehearsal
method itself; every stakeholder statement is marked as simulated.
"""

from __future__ import annotations

import copy
import uuid
from typing import Any

from .engine import DEFAULT_VALUES, SCENARIO


def _clip(value: str, limit: int) -> str:
    value = (value or "").strip()
    return value if len(value) <= limit else value[: limit - 1].rstrip() + "…"


def _short(label: str) -> str:
    label = (label or "").strip()
    return label if len(label) <= 10 else label[:9].rstrip() + "…"


def build_custom_scenario(
    title: str,
    context: str,
    deadline: str = "",
    reversibility: str = "medium",
    ideas: list[dict[str, Any]] | None = None,
    values: dict[str, float] | None = None,
) -> dict[str, Any]:
    """Return a scenario compatible with the deterministic rehearsal engine."""
    title = _clip(title, 80) or "我自己的决策"
    context = _clip(context, 600) or "我把一个还没有答案的问题放到了桌面上。"
    deadline = _clip(deadline, 40) or "待定"
    reversibility = reversibility if reversibility in {"low", "medium", "high"} else "medium"
    rev_label = {
        "low": "低可逆：一旦选择，回退成本较高",
        "medium": "中等可逆：可以调整方向，但要付出时间",
        "high": "高可逆：随时可以停下来重选",
    }[reversibility]
    profile_values = {
        key: max(0.0, min(1.0, float((values or {}).get(key, fallback))))
        for key, fallback in DEFAULT_VALUES.items()
    }

    ideas = [i for i in (ideas or []) if isinstance(i, dict) and i.get("label")][:4]
    if not ideas:
        ideas = [
            {
                "label": "先收集信息，再决定",
                "thesis": f"先为「{title}」补齐最关键的一条信息，而不是现在就押注。",
                "tradeoffs": ["会晚一点做决定", "需要主动去问/去查"],
            },
            {
                "label": "先做一个小实验，再决定",
                "thesis": f"用一个两周内能完成的小实验，验证「{title}」里最不确定的假设。",
                "tradeoffs": ["实验结果可能不支持你", "需要付出时间与注意力"],
            },
        ]

    evidence = [
        {
            "id": "ev_c_input",
            "claim": f"你写下的背景：{context}",
            "source": "你的输入",
            "date": "本稿",
            "confidence": 0.8,
            "scope": "仅限本决策稿",
            "kind": "user_input",
        },
        {
            "id": "ev_c_method",
            "claim": "这是一次排练，不是最终判决；任何一条路都可以在低成本实验后被修正。",
            "source": "决策排练方法",
            "date": "2026-12",
            "confidence": 1.0,
            "scope": "方法说明",
            "kind": "method",
        },
        {
            "id": "ev_c_experiment",
            "claim": "重大决策至少需要一个两周内可完成的验证动作，而不是只靠想象。",
            "source": "决策排练方法",
            "date": "2026-12",
            "confidence": 1.0,
            "scope": "方法说明",
            "kind": "method",
        },
        {
            "id": "ev_c_fit",
            "claim": "匹配度只反映你当前写下的价值观权重，不是对你这个人的评分。",
            "source": "产品说明",
            "date": "2026-12",
            "confidence": 1.0,
            "scope": "产品边界",
            "kind": "method",
        },
        {
            "id": "ev_c_revise",
            "claim": "你可以在任何阶段回到驾驶舱，修改假设、补证据，或换一条路。",
            "source": "产品说明",
            "date": "2026-12",
            "confidence": 1.0,
            "scope": "产品边界",
            "kind": "method",
        },
        {
            "id": "ev_c_deadline",
            "claim": f"这条决策的截止时间是 {deadline}；在此之前，先做一次最便宜的验证。",
            "source": "你的输入",
            "date": "本稿",
            "confidence": 0.7,
            "scope": "仅限本决策稿",
            "kind": "user_input",
        },
    ]

    assumptions = [
        {
            "id": "asm_c_info",
            "text": "我现在的纠结，主要来自信息不足，而不是能力不足。",
            "confidence": 0.5,
            "falsifier": "做完 2 次真实访谈后仍然无法区分两条路，说明问题可能是价值排序，而不是信息。",
            "category": "information",
        },
        {
            "id": "asm_c_time",
            "text": "我能在两周内挤出至少 3 小时，做一个低成本的验证动作。",
            "confidence": 0.6,
            "falsifier": "连续两周都没有 3 小时，说明当前的时间约束需要先被处理。",
            "category": "constraint",
        },
        {
            "id": "asm_c_fit",
            "text": "我写下的价值观权重，能代表我真正在意的东西。",
            "confidence": 0.5,
            "falsifier": "做完实验后，我愿意重新调整权重，说明现在的排序只是临时假设。",
            "category": "values",
        },
        {
            "id": "asm_c_reverse",
            "text": "即使选错，我也还有至少一条可执行的退路。",
            "confidence": 0.5,
            "falsifier": "如果发现没有任何退路，应先补退路，而不是继续加注。",
            "category": "risk",
        },
    ]

    experiments: list[dict[str, Any]] = []
    for i in range(8):
        experiments.append(
            {
                "id": f"exp_c_{i + 1}",
                "title": [
                    "找 2 位真实经历过的人聊 30 分钟",
                    "做一次 3 天的影子体验",
                    "读 3 份真实的招聘/培养方案",
                    "做一个小到可以失败的作品",
                ][i % 4],
                "action": [
                    "问他们：当初最意外的是什么？如果重来一次，会改哪一步？",
                    "跟着做一次真实任务，记录你感到能量上升或下降的时刻。",
                    "只看原始材料，不看二手总结；把硬约束抄下来。",
                    "限定 3 天，做一个能给别人看的最小版本。",
                ][i % 4],
                "cost": ["2 小时", "3 天", "2 小时", "3 天"][i % 4],
                "signal": "你能说出一个之前不知道的具体事实，或一个之前不愿承认的取舍。",
                "deadline": "两周内",
                "tests": ["asm_c_info"],
                "icon": ["message", "walk", "file", "build"][i % 4],
            }
        )

    stakeholders = [
        {
            "id": "c_advisor",
            "role": "导师",
            "name": "一位了解这条路的老师",
            "emoji": "🎓",
            "color": "#2E5A7A",
            "stance": "会先问你：你是想避开什么，还是想走向什么？",
            "statements": [
                {
                    "text": "先别问哪条路正确。先问：哪条路能在两周内给你一个真实的反馈？",
                    "claim": "把决策变成实验，而不是把实验变成决策。",
                    "evidence": ["ev_c_experiment"],
                    "confidence": 0.7,
                    "label": "模拟视角",
                    "simulated": True,
                }
            ],
        },
        {
            "id": "c_parent",
            "role": "家人",
            "name": "关心你稳定的人",
            "emoji": "🏠",
            "color": "#B08D57",
            "stance": "会担心你走弯路，但更怕你一直不快乐。",
            "statements": [
                {
                    "text": "我们不是要你选最稳的，是希望你选完之后，还能好好生活。",
                    "claim": "稳定不是唯一目标，但它是一个需要被看见的约束。",
                    "evidence": ["ev_c_input"],
                    "confidence": 0.5,
                    "label": "模拟视角",
                    "simulated": True,
                }
            ],
        },
        {
            "id": "c_recruiter",
            "role": "招聘官",
            "name": "一个只看证据的人",
            "emoji": "💼",
            "color": "#5A6B4F",
            "stance": "不关心你的纠结，只关心你做过什么。",
            "statements": [
                {
                    "text": "你说喜欢，不算证据；你做过一个完整项目，才算。",
                    "claim": "用作品和经历证明，而不是用自我叙述证明。",
                    "evidence": ["ev_c_experiment"],
                    "confidence": 0.6,
                    "label": "模拟视角",
                    "simulated": True,
                }
            ],
        },
        {
            "id": "c_peer",
            "role": "同行者",
            "name": "一个走过类似路的人",
            "emoji": "🧭",
            "color": "#C7462D",
            "stance": "会告诉你：别人的答案，只能当参考。",
            "statements": [
                {
                    "text": "我当时也以为选错就完了。后来发现，真正改变我的是那次实习，不是那个选择。",
                    "claim": "选择之后的行动，常常比选择本身更重要。",
                    "evidence": ["ev_c_revise"],
                    "confidence": 0.5,
                    "label": "模拟视角",
                    "simulated": True,
                }
            ],
        },
        {
            "id": "c_future",
            "role": "未来的你",
            "name": "两年后的你",
            "emoji": "🕯️",
            "color": "#8E1B20",
            "stance": "不会怪你选错，只会问你有没有认真试过。",
            "statements": [
                {
                    "text": "我不需要你一次选对。我需要你留下足够的记录，让我知道你为什么这么选。",
                    "claim": "决策日志比“正确选择”更能保护未来的你。",
                    "evidence": ["ev_c_revise"],
                    "confidence": 0.5,
                    "label": "模拟视角",
                    "simulated": True,
                }
            ],
        },
    ]

    colors = ["#2E5A7A", "#C7462D", "#5A6B4F", "#B08D57"]
    cost_profiles = [
        {"gpa_risk": 0.72, "skill_gain": 0.78, "money_cost": 0.55, "stress": 0.68, "option_value": 0.82},
        {"gpa_risk": 0.25, "skill_gain": 0.38, "money_cost": 0.22, "stress": 0.42, "option_value": 0.38},
        {"gpa_risk": 0.55, "skill_gain": 0.62, "money_cost": 0.35, "stress": 0.58, "option_value": 0.66},
        {"gpa_risk": 0.32, "skill_gain": 0.66, "money_cost": 0.48, "stress": 0.52, "option_value": 0.70},
    ]
    base_profiles = [
        {"interest": 0.86, "stability": 0.34, "income": 0.46, "freedom": 0.82, "impact": 0.58},
        {"interest": 0.44, "stability": 0.90, "income": 0.58, "freedom": 0.34, "impact": 0.42},
        {"interest": 0.90, "stability": 0.36, "income": 0.54, "freedom": 0.68, "impact": 0.64},
        {"interest": 0.62, "stability": 0.62, "income": 0.50, "freedom": 0.54, "impact": 0.72},
    ]
    dims = copy.deepcopy(SCENARIO["dimensions"])
    values_def = copy.deepcopy(SCENARIO["values"])
    options: list[dict[str, Any]] = []
    for i, idea in enumerate(ideas):
        label = _clip(str(idea.get("label") or f"第 {i + 1} 条路"), 40)
        thesis = _clip(str(idea.get("thesis") or f"先为「{title}」保留一个可验证的方向。"), 240)
        tradeoffs = [
            _clip(str(x), 120)
            for x in (idea.get("tradeoffs") or ["信息仍然不足", "需要自己承担验证成本"])
            if str(x).strip()
        ][:3]
        if not tradeoffs:
            tradeoffs = ["信息仍然不足", "需要自己承担验证成本"]
        failure = _clip(str(idea.get("failure") or "三个月后仍没有正向信号"), 120)
        exp_ids = [f"exp_c_{i * 2 + 1}", f"exp_c_{i * 2 + 2}"]
        options.append(
            {
                "id": f"custom_opt_{i + 1}",
                "label": label,
                "short": _short(label),
                "tagline": _clip(thesis, 64),
                "thesis": thesis,
                "color": colors[i % 4],
                "timeline": [
                    {
                        "period": "现在",
                        "title": "先验证最关键的一步",
                        "detail": f"不要先做重大承诺。先完成「{experiments[i * 2]['title']}」，把想象换成事实。",
                        "risk": "实验太小，可能看不出差异；但它至少能排除一个错误假设。",
                        "evidence": ["ev_c_experiment", "ev_c_input"],
                    },
                    {
                        "period": "3 个月",
                        "title": "把假设变成行动",
                        "detail": f"如果第一步有正向信号，再投入 3 个月：{thesis}",
                        "risk": tradeoffs[0],
                        "evidence": ["ev_c_input", "ev_c_fit"],
                    },
                    {
                        "period": "6 个月",
                        "title": "扩大有效部分",
                        "detail": "保留有效的动作，砍掉只是让你安心的动作；每两周记录一次真实反馈。",
                        "risk": tradeoffs[1] if len(tradeoffs) > 1 else "容易把忙碌当成进展。",
                        "evidence": ["ev_c_revise"],
                    },
                    {
                        "period": "1 年后",
                        "title": "复盘与退路",
                        "detail": "回看决策日志：哪些假设被证实，哪些被推翻；如果方向不对，启动退路而不是加注。",
                        "risk": "沉没成本会让你不愿意承认方向错误。",
                        "evidence": ["ev_c_revise", "ev_c_method"],
                    },
                ],
                "costs": {
                    d["key"]: round(cost_profiles[i % 4].get(d["key"], 0.5), 2) for d in dims
                },
                "gains": [
                    "把模糊的纠结变成可验证的阶段",
                    "保留调整空间，而不是一次性押注",
                    "用真实反馈替代想象",
                ],
                "tradeoffs": tradeoffs,
                "failure_modes": [
                    {
                        "trigger": failure,
                        "fallback": "回到实验场，缩小范围或换一条路；不要用沉没成本说服自己继续。",
                        "note": "退路不是失败，是把选择权拿回来。",
                    },
                    {
                        "trigger": "发现自己的价值观排序变了",
                        "fallback": "回到驾驶舱，重新调整权重，再看四条路；允许自己改主意。",
                        "note": "改变主意不是不坚定，是新证据进来了。",
                    },
                ],
                "experiment_ids": exp_ids,
                "stakeholder_ids": [s["id"] for s in stakeholders],
                "value_fit": {
                    v["key"]: round(
                        0.72 * base_profiles[i % 4].get(v["key"], 0.5)
                        + 0.28 * profile_values.get(v["key"], 0.5),
                        2,
                    )
                    for v in values_def
                },
            }
        )

    return {
        "id": "custom_" + uuid.uuid4().hex[:10],
        "title": title,
        "subtitle": "你写下的决策 · 一份尚未定稿的排练稿",
        "deadline": deadline,
        "deadline_label": "你设定的截止",
        "reversibility": reversibility,
        "reversibility_label": rev_label,
        "opening": context,
        "persona": {
            "name": "你",
            "school": "",
            "major": "",
            "year": "",
            "gpa": "",
            "city": "",
            "summary": context,
        },
        "values": values_def,
        "constraints": [
            {"key": "deadline", "label": "截止", "value": deadline},
            {"key": "reversibility", "label": "可逆性", "value": rev_label},
        ],
        "dimensions": dims,
        "options": options,
        "assumptions": assumptions,
        "evidence": evidence,
        "stakeholders": stakeholders,
        "experiments": experiments,
    }
