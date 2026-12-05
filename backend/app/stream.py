import json
from typing import Any, AsyncIterator

import httpx

from .config import GLM_API_KEY, GLM_BASE_URL, GLM_MODEL, LLM_ENABLED, LLM_TIMEOUT


async def stream_theater_answer(system: str, user: str) -> AsyncIterator[str]:
    """Yield JSON-encoded SSE messages, one per model token."""
    if not LLM_ENABLED:
        yield json.dumps({"type": "error", "detail": "模型未配置"}, ensure_ascii=False)
        return

    payload: dict[str, Any] = {
        "model": GLM_MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": 0.4,
        "max_tokens": 500,
        "stream": True,
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(LLM_TIMEOUT)) as client:
            async with client.stream(
                "POST",
                f"{GLM_BASE_URL.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {GLM_API_KEY}"},
                json=payload,
            ) as response:
                if response.status_code == 429:
                    yield json.dumps({"type": "error", "detail": "请求过多，请稍后再试"}, ensure_ascii=False)
                    return
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data = line[6:].strip()
                    if data == "[DONE]":
                        break
                    try:
                        delta = json.loads(data)["choices"][0]["delta"].get("content", "")
                    except (json.JSONDecodeError, KeyError, IndexError):
                        continue
                    if delta:
                        yield json.dumps({"type": "delta", "text": delta}, ensure_ascii=False)
    except Exception as exc:  # noqa: BLE001 - stream errors must be delivered to the client
        yield json.dumps({"type": "error", "detail": str(exc)}, ensure_ascii=False)
