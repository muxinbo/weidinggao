import pytest

from app import engine


def _decision():
    return engine.new_decision(engine.demo_profile())


def test_fit_score_is_weighted_by_profile():
    """The core selling point: change the value weights, the fit must change."""
    option = {
        "value_fit": {
            "interest": 0.9,
            "stability": 0.1,
            "income": 0.5,
            "freedom": 0.8,
            "impact": 0.5,
        }
    }
    prof_interest = {
        "values": {
            "interest": 1.0,
            "stability": 0.0,
            "income": 0.0,
            "freedom": 0.0,
            "impact": 0.0,
        }
    }
    prof_stability = {
        "values": {
            "interest": 0.0,
            "stability": 1.0,
            "income": 0.0,
            "freedom": 0.0,
            "impact": 0.0,
        }
    }
    a = engine.fit_score(prof_interest, option)
    b = engine.fit_score(prof_stability, option)
    assert a == 90
    assert b == 10
    assert a > b


def test_fit_score_defaults_missing_values():
    option = {"value_fit": {"interest": 0.8}}
    score = engine.fit_score({}, option)
    assert 0 <= score <= 100


def test_new_decision_has_consistent_state():
    d = _decision()
    assert len(d["state"]["assumptions"]) == len(d["scenario"]["assumptions"])
    assert len(d["state"]["experiments"]) == len(d["scenario"]["experiments"])
    assert d["version"] == "v0.1"
    assert len(d["state"]["journal"]) == 1


def test_complete_experiment_updates_confidence_version_and_journal():
    d = _decision()
    before_ver = d["version"]
    exp = d["scenario"]["experiments"][0]
    aid = exp["tests"][0]
    before_conf = next(a["confidence"] for a in d["state"]["assumptions"] if a["id"] == aid)

    d = engine.complete_experiment(d, exp["id"], "confirmed", "真的做了")

    after_conf = next(a["confidence"] for a in d["state"]["assumptions"] if a["id"] == aid)
    assert after_conf > before_conf
    assert d["version"] != before_ver
    assert d["state"]["journal"][-1]["kind"] == "experiment"


def test_refuted_experiment_lowers_confidence():
    d = _decision()
    exp = d["scenario"]["experiments"][0]
    aid = exp["tests"][0]
    before = next(a["confidence"] for a in d["state"]["assumptions"] if a["id"] == aid)
    d = engine.complete_experiment(d, exp["id"], "refuted")
    after = next(a["confidence"] for a in d["state"]["assumptions"] if a["id"] == aid)
    assert after < before


def test_experiment_result_validation():
    d = _decision()
    with pytest.raises(ValueError):
        engine.complete_experiment(d, d["scenario"]["experiments"][0]["id"], "maybe")


def test_theater_marks_every_statement_simulated():
    d = _decision()
    result = engine.theater(d, d["scenario"]["options"][0]["id"])
    for s in result["stakeholders"]:
        for st in s["statements"]:
            assert st["simulated"] is True
            assert "evidence_detail" in st


def test_theater_appends_explored_option():
    d = _decision()
    oid = d["scenario"]["options"][1]["id"]
    engine.theater(d, oid)
    assert oid in d["state"]["explored_options"]


def test_failure_sets_reviewed_flag():
    d = _decision()
    assert d["state"]["failure_reviewed"] is False
    engine.failure(d, d["scenario"]["options"][0]["id"])
    assert d["state"]["failure_reviewed"] is True


def test_choose_sets_chosen_option():
    d = _decision()
    oid = d["scenario"]["options"][0]["id"]
    engine.choose(d, oid)
    assert d["state"]["chosen_option"] == oid
    assert d["state"]["clarity"]["parts"]["choice"] == 10


def test_export_contains_quality_and_disclaimer():
    d = _decision()
    md = engine.export_markdown(d)
    assert "决策质量" in md
    assert "证据密度" in md
    assert "未定稿" in md
    for o in d["scenario"]["options"]:
        assert o["label"] in md


def test_quality_dims_in_range():
    d = _decision()
    q = d["state"]["quality"]
    for k in ("framing", "evidence", "assumptions", "experiments", "alternatives", "failure", "overall"):
        assert 0 <= q[k] <= 100, k


def test_clarity_parts_sum_to_score():
    d = _decision()
    c = d["state"]["clarity"]
    assert sum(c["parts"].values()) == c["score"]


def test_add_custom_option_is_evidence_bound():
    d = _decision()
    d = engine.add_custom_option(d, "去创业", "做一个最小产品", "做不出来", "找 3 个用户聊")
    o = d["scenario"]["options"][-1]
    assert o["id"].startswith("custom_")
    assert o["experiment_ids"]
    assert o["stakeholder_ids"]
    assert "fit_scores" in d["state"] and o["id"] in d["state"]["fit_scores"]


def test_add_custom_option_has_hard_limit():
    d = _decision()
    engine.add_custom_option(d, "A 路", "假设一", "失败一", "实验一")
    with pytest.raises(ValueError):
        engine.add_custom_option(d, "B 路", "假设二", "失败二", "实验二")
        engine.add_custom_option(d, "C 路", "假设三", "失败三", "实验三")


def test_catalog_has_two_playable_scenarios():
    c = engine.catalog()
    assert len(c["scenarios"]) >= 2
    assert {s["id"] for s in c["scenarios"]} >= {"major_transfer", "postgrad_job"}


def test_fit_score_accepts_empty_option():
    assert 0 <= engine.fit_score({}, {}) <= 100


def test_new_decision_uses_requested_scenario():
    d = engine.new_decision(engine.demo_profile(), scenario_id="postgrad_job")
    assert d["scenario"]["id"] == "postgrad_job"
    assert d["scenario"]["title"] == "要不要先考研，还是直接就业？"


def test_hash_chain_is_valid_after_new_decision():
    d = _decision()
    r = engine.verify_chain(d)
    assert r["valid"] is True
    assert r["revisions"] == 1


def test_hash_chain_grows_after_experiment():
    d = _decision()
    exp = d["scenario"]["experiments"][0]
    d = engine.complete_experiment(d, exp["id"], "confirmed")
    r = engine.verify_chain(d)
    assert r["valid"] is True
    assert r["revisions"] == 2


def test_hash_chain_detects_tampering():
    d = _decision()
    d["state"]["assumptions"][0]["confidence"] = 0.99
    r = engine.verify_chain(d)
    assert r["valid"] is False
    assert "mismatch" in r["reason"]


def test_hash_chain_detects_broken_prev():
    d = _decision()
    d["state"]["hash_chain"][0]["prev"] = "tampered"
    r = engine.verify_chain(d)
    assert r["valid"] is False
