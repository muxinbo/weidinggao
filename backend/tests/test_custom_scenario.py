from app.custom_scenario import build_custom_scenario


def test_custom_scenario_uses_profile_values():
    values = {
        "interest": 1.0,
        "stability": 0.0,
        "income": 0.0,
        "freedom": 0.0,
        "impact": 0.0,
    }
    s = build_custom_scenario(
        "要不要休学",
        "我想做独立开发",
        "",
        "medium",
        [
            {"label": "休学", "thesis": "做一年独立项目", "tradeoffs": ["没收入"]},
            {"label": "不休", "thesis": "边上学边做", "tradeoffs": ["时间少"]},
        ],
        values=values,
    )
    fits = [o["value_fit"]["interest"] for o in s["options"]]
    assert max(fits) - min(fits) > 0.1


def test_custom_scenario_never_invents_external_facts():
    s = build_custom_scenario("标题", "我的背景", "", "high")
    for e in s["evidence"]:
        assert e["source"] in {"你的输入", "决策排练方法", "产品说明"}
    for st in s["stakeholders"]:
        for statement in st["statements"]:
            assert statement.get("simulated") is True


def test_custom_scenario_keeps_two_to_four_options():
    # The product deliberately allows a blank/two-path decision, so it must
    # not pad generic "第 3/4 条路" placeholders.
    s = build_custom_scenario("标题", "背景", "", "medium", [])
    assert 2 <= len(s["options"]) <= 4
