# 《未定稿》TRAE 关键任务操作指引

> 参赛要求：作品须在 2026-11-18 至 12-25 期间，使用 TRAE 从 0 到 1 完成；提交 ≥3 张关键步骤截图 + ≥3 个关键任务 Session ID。

## 0. 准备

- 用 TRAE 打开项目根目录：`D:\trae创造力大赛`
- 选择支持代码编辑的模型
- 每个任务**新建一个独立会话**
- 任务完成后立刻：
  1. 截图（提示词 + TRAE 的改动/终端输出）
  2. 记录 Session ID
  3. 把 ID 与截图文件名填入下表

> Session ID 必须来自你本人在 TRAE 中真实执行的任务，不能编造。
> 每个任务都应真实修改代码，并产生可核验的 git diff。

## 1. 三个关键任务

### 任务 1：新增「考研 vs 就业」场景

**提示词（直接粘贴）：**

```text
请阅读 backend/app/data/scenario_major_transfer.json 和 backend/app/engine.py 的场景加载逻辑，为《未定稿》新增第二个决策场景「本科毕业后考研还是直接就业？」。

要求：
1. 新建 backend/app/data/scenario_postgrad_job.json，沿用现有 JSON 结构。
2. 4 个 option：考研、直接就业、考公/国企、出国。
3. 每个 option 至少 4 个时间线节点，包含 costs、gains、tradeoffs、failure_modes、experiment_ids、stakeholder_ids、value_fit。
4. 8–12 条 evidence，必须带 source/date/confidence/scope，并明确标注哪些是示例数据。
5. 4–5 个 stakeholder，statements 带 evidence/confidence/label。
6. 8–12 个 experiment，带 cost/deadline/signal/assumption_id。
7. 在 engine.py 中注册第二个场景，确保 /api/meta 返回 2 个场景，原有转专业场景不受影响。
8. 运行 backend/selftest.py，报告结果。
```

**验收：**

- `/api/meta` 返回 2 个场景
- 新场景 4 个 option、每个 4 节点
- `selftest.py` 通过
- 原有转专业场景的接口与页面不回归

**截图建议：** TRAE 对话中的 JSON diff + 终端 selftest 输出

---

### 任务 2：决策质量 6 维评分

**提示词（直接粘贴）：**

```text
请为《未定稿》实现「决策质量 6 维评分」。

后端：
1. 在 backend/app/engine.py 新增 quality(decision) 函数，输出 6 个 0–100 分：
   framing（框定）、evidence（证据）、assumptions（假设）、alternatives（替代）、failure（失败退路）、experiment（实验）。
2. 计算 overall 与一句话建议；无数据时给出合理基线，不报错。
3. 新增 GET /api/decisions/{id}/quality 接口。

前端：
4. 在 frontend/src/components/Journal.tsx 增加「决策质量」卡片，展示 6 维条形与 overall。
5. 类型定义加到 frontend/src/types.ts，API 调用加到 frontend/src/api.ts。

完成后运行 backend/selftest.py 和前端 npx tsc --noEmit，报告改动与结果。
```

**验收：**

- 新接口返回 6 维 + overall
- Journal 页面出现「决策质量」卡
- `tsc --noEmit` 0 错误
- 原有实验/版本/日志流程不回归

**截图建议：** 后端函数 diff + 前端卡片截图

---

### 任务 3：证据完整性回归测试

**提示词（直接粘贴）：**

```text
请为《未定稿》增加证据完整性回归测试 backend/test_integrity.py。

校验规则：
1. 每个 option 的 experiment_ids、stakeholder_ids 都必须在 experiments/stakeholders 中存在。
2. 每个 assumption_id 至少被一个 experiment 引用。
3. 每个 evidence 的 id 唯一，source/date/confidence/scope 非空。
4. 每个 option 至少 4 个 timeline 节点。
5. 每个 stakeholder statement 的 evidence 引用必须存在。

运行测试，修复发现的问题；在 backend/selftest.py 中调用或说明如何单独运行。
不要修改演示数据的语义，只修复引用错误与缺失字段。
```

**验收：**

- `python backend/test_integrity.py` 通过
- `selftest.py` 通过
- 修复内容有明确说明

**截图建议：** 测试文件 diff + 终端通过输出

---

## 2. Session ID 记录表

| 任务 | Session ID | 时间 | 截图文件 | 改动摘要 |
|---|---|---|---|---|
| 任务 1：考研 vs 就业 |  |  |  |  |
| 任务 2：决策质量 6 维 |  |  |  |  |
| 任务 3：证据完整性测试 |  |  |  |  |

## 3. 如何复制 Session ID

以 TRAE 当前版本为准，任选一种：

- 双击对话区域，查看是否出现复制 Session ID 的入口
- 会话标题旁的「⋯ / 更多」菜单
- 任务详情页的「分享 / 复制链接」中是否包含会话 ID

> 如果找不到，优先保证截图与 git diff 可核验；Session ID 以 TRAE 实际提供的为准。

## 4. 截图规范

- ≥3 张，建议 6 张（每个任务 2 张：提示词/对话 + 代码或终端）
- 分辨率 ≥1280×720
- 画面包含 TRAE 界面、任务提示词、代码改动或终端结果
- 不要露出无关的个人信息

## 5. 合规叙事模板

> 本项目于 2026 年 11 月赛事开启后立项，使用 TRAE 完成需求拆解、决策对象设计、情景引擎开发、前端交互实现、证据层构建、测试与部署。开发过程中的关键任务 Session ID 与截图见附件。

请确保以上表述与你的真实开发记录一致；不要提交无法核验的 Session ID。
