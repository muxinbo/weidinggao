"""证据完整性回归测试：校验 scenario_major_transfer.json 的内部引用一致性。

仅使用标准库，失败时打印具体缺失项并以非零退出码结束。
"""

import json
import sys
from pathlib import Path

DATA_FILE = Path(__file__).resolve().parent / "app" / "data" / "scenario_major_transfer.json"

EXPECTED_TIMELINE_NODES = 4


def load_scenario():
    with DATA_FILE.open("r", encoding="utf-8") as f:
        return json.load(f)


def check(scenario):
    errors = []

    experiments = {e["id"] for e in scenario.get("experiments", [])}
    stakeholders = {s["id"] for s in scenario.get("stakeholders", [])}
    evidence = {e["id"] for e in scenario.get("evidence", [])}
    dimensions = {d["key"] for d in scenario.get("dimensions", [])}

    for option in scenario.get("options", []):
        oid = option["id"]

        for eid in option.get("experiment_ids", []):
            if eid not in experiments:
                errors.append(f"option {oid}: experiment_id 缺失 -> {eid}")

        for sid in option.get("stakeholder_ids", []):
            if sid not in stakeholders:
                errors.append(f"option {oid}: stakeholder_id 缺失 -> {sid}")

        timeline = option.get("timeline", [])
        if len(timeline) != EXPECTED_TIMELINE_NODES:
            errors.append(
                f"option {oid}: timeline 节点数为 {len(timeline)}，期望 {EXPECTED_TIMELINE_NODES}"
            )
        for i, node in enumerate(timeline):
            if not node.get("period"):
                errors.append(f"option {oid}: timeline[{i}] 缺少 period")
            for ev in node.get("evidence", []):
                if ev not in evidence:
                    errors.append(f"option {oid}: timeline[{i}] evidence 缺失 -> {ev}")

        costs = option.get("costs", {})
        for key in dimensions:
            if key not in costs:
                errors.append(f"option {oid}: costs 缺少维度 key -> {key}")

    for sh in scenario.get("stakeholders", []):
        for i, st in enumerate(sh.get("statements", [])):
            for ev in st.get("evidence", []):
                if ev not in evidence:
                    errors.append(f"stakeholder {sh['id']}: statements[{i}] evidence 缺失 -> {ev}")

    for asm in scenario.get("assumptions", []):
        if not str(asm.get("falsifier", "")).strip():
            errors.append(f"assumption {asm['id']}: falsifier 为空")

    for exp in scenario.get("experiments", []):
        if not exp.get("tests"):
            errors.append(f"experiment {exp['id']}: tests 为空")

    return errors


def main():
    scenario = load_scenario()
    errors = check(scenario)

    if errors:
        print("FAIL: 发现证据完整性问题")
        for err in errors:
            print(f"  - {err}")
        return 1

    print("PASS: 证据完整性校验全部通过")
    print(f"  options: {len(scenario.get('options', []))}")
    print(f"  evidence: {len(scenario.get('evidence', []))}")
    print(f"  assumptions: {len(scenario.get('assumptions', []))}")
    print(f"  experiments: {len(scenario.get('experiments', []))}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
