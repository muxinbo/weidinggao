import json

from app import engine


def main() -> None:
    catalog = engine.catalog()
    print("CATALOG", catalog["title"], "options", len(catalog["options"]), "evidence", catalog["evidence_count"])

    decision = engine.new_decision()
    print("DECISION", decision["id"], decision["version"], "assumptions", len(decision["state"]["assumptions"]))
    print("OPTIONS", [o["short"] for o in decision["scenario"]["options"]])

    theater = engine.theater(decision, "transfer_cs")
    print("THEATER", theater["option"]["label"], "stakeholders", len(theater["stakeholders"]))
    print("FIRST", theater["stakeholders"][0]["role"], theater["stakeholders"][0]["statements"][0]["text"][:40])

    failure = engine.failure(decision, "transfer_cs")
    print("FAILURE", len(failure["failure_modes"]), "modes")

    exps = engine.experiments(decision, "transfer_cs")
    print("EXPERIMENTS", len(exps), [e["title"] for e in exps[:3]])

    decision = engine.complete_experiment(decision, "exp_ds", "confirmed", "调试时很投入")
    print("AFTER", decision["version"], "journal", len(decision["state"]["journal"]))
    print("CONF", [a for a in decision["state"]["assumptions"] if a["id"] == "asm_interest"])

    md = engine.export_markdown(decision)
    print("EXPORT", len(md), "chars")
    print(md.splitlines()[0])

    quality = decision["state"].get("quality") or engine.quality(decision)
    assert "决策质量（6 维）" in md, "导出缺少「决策质量（6 维）」章节"
    assert "这不是对你人的评分" in md, "导出缺少质量声明"
    assert str(quality["overall"]) in md, f"导出缺少综合分 {quality['overall']}"
    print("quality export ok")


if __name__ == "__main__":
    main()
