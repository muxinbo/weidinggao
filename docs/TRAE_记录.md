# 《未定稿》TRAE 关键任务记录

> 项目：未定稿 · AI 人生决策排练场（TRAE AI 全国大学生创造力大赛 · 校园生活）
> 本文只记录在本届赛事期间，使用 TRAE 对这个项目真实执行的任务。Session ID 与截图均可核验，不伪造。

## 记录表

| # | 任务 | Session ID | 时间 | 关键改动 | 验证 |
|---|---|---|---|---|---|
| 1 | 证据完整性回归测试 | `6b11098ac512a3a2e39dc5ab` | 2026-12-03 | 新增 `backend/test_integrity.py` | PASS：options 4 / evidence 12 / assumptions 6 / experiments 12；7 项引用校验 |
| 2 | 待执行 | — | — | — | — |
| 3 | 待执行 | — | — | — | — |

## 任务 1：证据完整性回归测试

- **Session ID**：`6b11098ac512a3a2e39dc5ab`
- **提示词摘要**：为《未定稿》新增 `backend/test_integrity.py`，用纯标准库校验场景数据的引用完整性：option 的 experiment_ids / stakeholder_ids、timeline 的 evidence、stakeholder statements 的 evidence、assumption 的 falsifier、experiment 的 tests、每个 option 的 4 个 timeline 节点与 costs 覆盖全部 dimensions；失败非零退出，成功打印 PASS 与统计。
- **Agent 改动**：新增 `backend/test_integrity.py`（92 行）；未修改业务代码与场景数据。
- **验证**：本地运行 `python backend/test_integrity.py` 通过——options 4、evidence 12、assumptions 6、experiments 12，7 项校验全过；负向注入（临时删除引用）能正确失败。观察：`ev_mental_load` 当前未被任何 timeline/statement 引用，不影响测试，属于数据层可进一步利用的证据。
- **截图**：`docs/screenshots/trae_6b11098ac512a3a2e39dc5ab.png`（TRAE 会话与测试输出）。
- **诚实说明**：这是对场景数据“引用是否闭合”的回归测试，不代表对用户决策质量的实证效度；它保证的是产品叙事里的每条证据都能被追溯，不会出现指向不存在来源的“伪证据”。

## 复现方法

- TRAE CN 3.4.28，工作区 `D:\trae创造力大赛`，以 `--remote-debugging-port=9222` 启动。
- Session ID 来自 TRAE 会话容器的 `[data-session-id]` 属性（24 位十六进制）；截图来自同一会话窗口。
- 任务 2/3 完成后继续在此表追加，不覆盖历史记录。
