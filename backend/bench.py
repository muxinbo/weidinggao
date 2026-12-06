"""Simple API benchmark: standard library only, no extra dependencies."""

import statistics
import time
import urllib.request

BASE = "http://127.0.0.1:8000"
PATHS = [
    "/api/health",
    "/api/meta",
    "/api/demo",
    "/api/decisions/demo_major_transfer",
]

for path in PATHS:
    samples = []
    for _ in range(10):
        t0 = time.perf_counter()
        with urllib.request.urlopen(BASE + path, timeout=30) as r:
            r.read()
        samples.append((time.perf_counter() - t0) * 1000)
    print(
        f"{path:45s} mean={statistics.mean(samples):7.1f}ms  "
        f"p95={sorted(samples)[9]:7.1f}ms"
    )
