# 《未定稿》TRAE 关键任务记录

> 项目：未定稿 · AI 人生决策排练场（TRAE AI 全国大学生创造力大赛 · 校园生活）
> 本文只记录在本届赛事期间，使用 TRAE 对这个项目真实执行的任务。Session ID 与截图均可核验，不伪造。

## 记录表

| # | 任务 | Session ID | 时间 | 关键改动 | 验证 |
|---|---|---|---|---|---|
| 1 | 证据完整性回归测试 | `6b11098ac512a3a2e39dc5ab` | 2026-12-03 | 新增 `backend/test_integrity.py` | PASS：options 4 / evidence 12 / assumptions 6 / experiments 12；7 项引用校验 |
| 2 | 决策质量 6 维评分 | `6b110a4fc512a3a2e39dc5bd` | 2026-12-03 | 新增 quality() + API + Journal 质量卡 | tsc 0；selftest 通过；质量 21→50 |
| 3 | 导出决策质量到 Markdown | `6b110c92c512a3a2e39dc5f3` | 2026-12-03 | engine.py +12、selftest.py +6 | EXPORT 3021 chars；quality export ok |

## 任务 1：证据完整性回归测试

- **Session ID**：`6b11098ac512a3a2e39dc5ab`
- **提示词摘要**：为《未定稿》新增 `backend/test_integrity.py`，用纯标准库校验场景数据的引用完整性：option 的 experiment_ids / stakeholder_ids、timeline 的 evidence、stakeholder statements 的 evidence、assumption 的 falsifier、experiment 的 tests、每个 option 的 4 个 timeline 节点与 costs 覆盖全部 dimensions；失败非零退出，成功打印 PASS 与统计。
- **Agent 改动**：新增 `backend/test_integrity.py`（92 行）；未修改业务代码与场景数据。
- **验证**：本地运行 `python backend/test_integrity.py` 通过——options 4、evidence 12、assumptions 6、experiments 12，7 项校验全过；负向注入（临时删除引用）能正确失败。观察：`ev_mental_load` 当前未被任何 timeline/statement 引用，不影响测试，属于数据层可进一步利用的证据。
- **截图**：`docs/screenshots/trae_6b11098ac512a3a2e39dc5ab.png`（TRAE 会话与测试输出）。
- **诚实说明**：这是对场景数据“引用是否闭合”的回归测试，不代表对用户决策质量的实证效度；它保证的是产品叙事里的每条证据都能被追溯，不会出现指向不存在来源的“伪证据”。

## 任务 2：决策质量 6 维评分

- **Session ID**：`6b110a4fc512a3a2e39dc5bd`
- **提示词摘要**：在 `backend/app/engine.py` 新增 `quality(decision)`，六维（framing / evidence / assumptions / experiments / alternatives / failure），并记录 `explored_options` 与 `failure_reviewed`；在 `/api/decisions/{id}` 返回 `state.quality`；前端 `types.ts` + `Journal.tsx` 增加「决策质量 · 6 维」纸卡。
- **Agent 改动**：`backend/app/engine.py` +63、`backend/app/main.py` +16/-5、`frontend/src/types.ts` +12、`frontend/src/components/Journal.tsx` +52。
- **人工复核补强**：Journal 质量卡加免责声明“这不是对你人的评分，是这份稿子的证据密度。”；左栏加 NEXT REVISION 虚线卡；`纸面评分` 改为蓝色 Stamp。核心评分逻辑与卡片结构由 TRAE 任务完成。
- **验证**：`npx tsc --noEmit` 0 错误；`python backend/selftest.py` 通过；API 流程 Q0 21 → theater 25 → failure 37 → 完成 1 个实验 41 → choose 50，六维随行为上升；截图 `docs/screenshots/journal_quality.png`。
- **诚实说明**：质量分是“这份稿子做了多少可验证工作”的度量，不是对人的评分，也不是决策正确率；权重是产品设计选择，后续可用真实用户数据校准。

## 任务 3：把决策质量写进导出 Markdown

- **Session ID**：`6b110c92c512a3a2e39dc5f3`
- **提示词摘要**：在 `engine.export_markdown` 中新增「决策质量（6 维）」章节（综合/六维/免责声明/建议），state 无 quality 时先计算；在 `selftest.py` 断言导出包含标题、免责声明与综合分。
- **Agent 改动**：`backend/app/engine.py` +12、`backend/selftest.py` +6。
- **说明**：导出里没有「决策清晰度」章节，Agent 将质量章节放在实验清单之后；语义正确。
- **验证**：`python backend/selftest.py` exit 0；EXPORT 3021 chars；输出 `quality export ok`；导出含 21/100、六维、声明与建议。
- **截图**：`docs/screenshots/trae_6b110c92c512a3a2e39dc5f3.png`。

## 复现方法

- TRAE CN 3.4.28，工作区 `D:\trae创造力大赛`，以 `--remote-debugging-port=9222` 启动。
- Session ID 来自 TRAE 会话容器的 `[data-session-id]` 属性（24 位十六进制）；截图来自同一会话窗口。
- 任务 2/3 完成后继续在此表追加，不覆盖历史记录。
