import pytest

from app import assist


@pytest.fixture(autouse=True)
def _llm_enabled_for_unit_tests(monkeypatch):
    # CI has no .env; unit tests explicitly provide the enabled state.
    monkeypatch.setattr(assist, "LLM_ENABLED", True)


def test_offline_draft_never_claims_glm():
    out = assist.offline_draft("我想去创业")
    assert out["source"] == "offline"
    assert out["confidence"] <= 0.35


@pytest.mark.asyncio
async def test_repair_claims_recovers_without_relaxing_guard(monkeypatch):
    async def fake(system, user, max_tokens=300):
        return {"claims": ["材料本科直接做研发很难"]}

    monkeypatch.setattr(assist, "_post_json", fake)
    data = {
        "role": "导师",
        "text": "材料本科直接做研发很难。",
        "claims": [],
        "evidence_ids": ["ev_real"],
        "confidence": 0.8,
    }
    pack = {"evidence": [{"id": "ev_real", "claim": "材料本科直接做研发很难"}]}
    out = await assist.repair_claims(data, pack)
    assert out["claims"] == ["材料本科直接做研发很难"]
    assert out["confidence"] <= 0.65


@pytest.mark.asyncio
async def test_no_evidence_forces_downgrade(monkeypatch):
    """The model can hallucinate, but the server-side guard must downgrade it."""

    async def fake(system, user, max_tokens=600):
        return {
            "role": "导师",
            "text": "量子计算很简单",
            "claims": [],
            "evidence_ids": ["ev_hallucinated"],
            "confidence": 0.9,
        }

    monkeypatch.setattr(assist, "_post_json", fake)
    pack = {"question": "量子计算？", "evidence": [{"id": "ev_real", "claim": "无关"}]}
    out = await assist.theater_answer(pack)

    assert out["role"] == "未定稿"
    assert out["confidence"] <= 0.3
    assert out["evidence_ids"] == []
    assert out["claims"] == []
    assert out["source"] == "glm"


@pytest.mark.asyncio
async def test_valid_evidence_keeps_role(monkeypatch):
    async def fake(system, user, max_tokens=600):
        return {
            "role": "导师",
            "text": "先做一个两周实验",
            "claims": ["实验优于空想"],
            "evidence_ids": ["ev_real"],
            "confidence": 0.8,
        }

    monkeypatch.setattr(assist, "_post_json", fake)
    pack = {"question": "怎么办？", "evidence": [{"id": "ev_real", "claim": "实验很重要"}]}
    out = await assist.theater_answer(pack)
    assert out["role"] == "导师"
    assert out["evidence_ids"] == ["ev_real"]
    assert out["confidence"] == 0.8


@pytest.mark.asyncio
async def test_llm_disabled_never_calls_model(monkeypatch):
    monkeypatch.setattr(assist, "LLM_ENABLED", False)
    out = await assist.theater_answer({"question": "？", "evidence": []})
    assert out["source"] == "offline"
    assert out["role"] == "未定稿"


def test_echo_question_is_rejected():
    question = "转专业最难的课是什么？"
    pack = {
        "question": question,
        "evidence": [{"id": "ev_materials_jobs", "claim": "材料本科直接做研发很难"}],
    }
    out = assist.apply_evidence_guard(
        {
            "role": "导师",
            "text": question,
            "claims": ["材料本科直接做研发很难"],
            "evidence_ids": ["ev_materials_jobs"],
            "confidence": 0.9,
        },
        pack,
    )
    assert out["role"] == "未定稿"
    assert out["text"] != question
    assert "还没有证据" in out["text"]
    assert out["evidence_ids"] == []
    assert out["confidence"] <= 0.3


def test_is_echo_answer():
    assert assist.is_echo_answer("转专业难吗？", "转专业难吗？") is True
    assert assist.is_echo_answer("先做两周实验，再决定。", "转专业难吗？") is False
    assert assist.is_echo_answer("", "转专业难吗？") is True
