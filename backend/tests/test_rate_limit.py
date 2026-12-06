import pytest
from fastapi.testclient import TestClient

from app import assist, main

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def _reset_rate_limits():
    main._hits.clear()
    yield
    main._hits.clear()


def test_assist_path_rate_limit(monkeypatch):
    async def fake(idea, evidence=None):
        return {"source": "offline", "label": idea}

    monkeypatch.setattr(assist, "assist_path", fake)
    codes = []
    for _ in range(25):
        r = client.post("/api/assist/path", json={"idea": "我想去实习"})
        codes.append(r.status_code)

    assert 429 in codes
    assert codes.index(429) >= 20


def test_custom_scenario_rate_limit():
    codes = []
    for i in range(9):
        r = client.post(
            "/api/scenarios/custom",
            json={
                "title": f"测试{i}",
                "context": "背景描述足够长",
                "options": ["路径 A", "路径 B"],
            },
        )
        codes.append(r.status_code)

    assert 429 in codes
    assert codes.index(429) >= 6
