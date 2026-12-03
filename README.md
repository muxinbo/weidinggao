# 未定稿 · AI 人生决策排练场

> 大学没有彩排，但人生可以预演。

《未定稿》不是又一个 AI 生涯助手，而是一个**决策排练系统**。

你带来一个真实的人生决策——要不要转专业、考研还是就业、出国还是 gap——它不替你下结论，而是把选择拆成可推演的分支，把每条路的代价、证据、利益相关者声音和失败退路摆到桌面上，再帮你找到成本最低的现实实验。

**产物不是一个聊天记录，而是一份可版本化、可推演、可校准的决策稿。**

---

## 1. 为什么做这件事

大学生真正昂贵的成本，不是学费，而是**在信息不足时做出不可逆的选择**。

- 学长学姐：样本极小，且是幸存者偏差
- 小红书/知乎：情绪化、极端案例、无法验证
- 职业规划课：通用、滞后、不针对个人约束
- 家长/导师：有自己的利益与时代经验偏差
- AI 聊天：给一个看似合理的答案，但不负责、不可验证

《未定稿》要解决的不是“信息太少”，而是**信息无法被组织成可验证的判断**。

---

## 2. 产品：从档案到 3D 推演，一条闭环

### 2.1 决策驾驶舱

不是聊天窗口，而是一张“人生分支图”：

- 4 条模型给出的未来路径：留在材料考研、转计算机就业、辅修/双学位、gap 做项目
- 每条路径有四年时间线、关键节点、五维代价（GPA/技能/金钱/压力/选择权）
- 每条路径带**匹配度**：根据你的价值观权重计算，而不是拍脑袋推荐
- 右侧是决策清晰度、假设面板、证据账本、实验场、决策日志

**3D 推演空间**：驾驶舱的「3D 推演」，把四条主路和你写下的那条路放进同一个可旋转的空间——从「现在」放射出五条已写的时间线，最后一条虚线是空白 ghost path；节点是可以提前验证的假设，白点是证据；拖拽旋转、滚轮缩放，点击任一条分支，它的匹配度、论点与四年时间线会在右侧档案里展开。3D 不是装饰：它把「选择」从一张表变成一个可以走进去的结构。

**第五条，由你写 · AI 起稿**：四条主路不是上限。驾驶舱底部留了一张空白档案卡——你可以直接写，也可以先给「AI 起稿」一句模糊的念头，它会把你的原话整理成名字、一句话、最担心的失败和两周实验；你仍然可以逐字修改。写完后，它作为一条「待验证」的假设进入时间线、平行剧场、退路与实验场；最多可写 2 条。模型的四条是起点，不是边界。

### 2.2 平行剧场

每个分支可以“开庭”：

- 导师、CS 招聘官、材料招聘官、父亲、未来的你
- 每个角色先拿证据包，再说话
- 每句话可展开来源、日期、置信度
- 所有角色明确标注“模拟视角”
- 反事实条带：展示“另一条路上的你”，抵抗幸存者偏差

### 2.3 退路分支

追问“如果我失败了呢？”：

- 延毕、挂科、实习落空、家庭反对、行业下行
- 每个失败模式给出触发条件、可退路径、批注
- 退路不是安慰，是可执行的 Plan B

### 2.4 实验场

产品不给“你应该”，而给“你可以先试”：

- 两周旁听一门 CS 核心课
- 找 2 位转专业学长各聊 30 分钟
- 用 10 小时做一个最小项目
- 抓 30 个目标岗位，统计真实技能要求

完成实验后选择“支持 / 推翻 / 部分修正”，系统会：

- 更新相关假设的置信度
- 提升决策清晰度
- 版本号 +0.1
- 写入决策日志

### 2.5 决策日志

- 记录决策稿的每一次修订
- 展示假设置信度的变化
- 可导出 Markdown 决策稿
- 长期形成个人决策校准曲线

---

## 3. 五个创新点

### 创新一：从“给建议”到“造一个决策对象”

市面上的 AI 生涯产品，产物是一段聊天记录。
《未定稿》的产物是一个结构化的决策对象：选项、分支、时间线、假设、证据、角色、实验、日志，全部可版本化、可对比、可导出。

### 创新二：证据约束的多智能体剧场

不是让 LLM 自由角色扮演，而是：

- 每个角色先拿到证据包，再说话
- 每句话带 `claims → evidence_ids → confidence`
- 没有证据支撑的判断，必须标注“推测”
- 用户可点击任何一句话，追溯到来源

### 创新三：反事实 + 最便宜实验引擎

- 每条分支自动生成“如果失败”的退路
- 自动推荐“最便宜的验证实验”：用最小成本换取最大信息量
- 实验完成后更新假设与置信度，而不是继续编故事

### 创新四：3D 决策空间

四条主路和你写下的第 5 条不是并排的卡片，而是同一个空间里同时存在的轨迹。节点是假设，白点是证据，分支的亮度是匹配度；点击任一条，论证、时间线与代价在档案里展开。3D 不是装饰，它让“同时看见所有的路”成为可能。

### 创新五：第五条，由你写

模型给四条主路，但人生不只有四个选项。驾驶舱底部永远留着一张空白档案卡：写下一条模型没给出的路——名字、一句话、最担心的失败、两周内能做的第一个实验。它不会被当成“正确选项”，而是以「待验证」的假设进入时间线、剧场、退路和实验场，和主路一样被证据与实验检验。AI 不替你选，也不替你限定选项；它把桌子留给你。

---

## 4. 可信度：反“算命”设计

| 机制 | 作用 |
|---|---|
| 假设面板 | 每个分支列出关键假设，用户可编辑、可推翻 |
| 证据账本 | 每条证据有来源、日期、适用范围、置信度 |
| 模拟标签 | 所有角色声音明确标注“模拟视角，不是事实” |
| 不确定性 | 给区间，不给点预测；给“什么会改变结论” |
| 反事实 | 主动展示“另一条路”，抵抗幸存者偏差 |
| 不给答案 | 只呈现 trade-off，最终选择权在用户 |
| 实验闭环 | 用真实世界反馈修正模型 |
| 方法与边界 | 产品内可随时打开，说明证据、推演与局限 |

> 我们不预测未来，我们帮你把未来拆成可以验证的假设。

---

## 5. 技术架构

```mermaid
flowchart TB
  subgraph FE["前端 · React + Vite + TS + Tailwind"]
    L[Landing]
    I[Intake 5 分钟上下文]
    C[Cockpit 决策驾驶舱]
    D[DecisionSpace 3D 推演]
    T[Theater 平行剧场]
    F[Failure 退路分支]
    E[Experiments 实验场]
    J[Journal 决策日志]
  end

  subgraph BE["后端 · FastAPI"]
    API[REST API]
    ENG[Scenario Engine 确定性情景引擎]
    FIT[价值观匹配 / 决策清晰度]
    EXP[实验与版本管理]
    MD[Markdown 导出]
  end

  subgraph DATA["数据"]
    S[(SQLite)]
    J1[scenario_major_transfer.json]
  end

  FE -->|/api| API
  API --> ENG
  API --> FIT
  API --> EXP
  API --> MD
  ENG --> J1
  API --> S
```

### 技术栈

- 前端：React 18、Vite 5、TypeScript、TailwindCSS 3、Framer Motion、lucide-react、three / @react-three/fiber / @react-three/drei（3D 推演空间，懒加载）
- 后端：FastAPI、Pydantic、SQLite
- 视觉：纸面手稿 / 红笔批注 / 脚注证据 / 版本印章
- AI：可选 GLM-4-Flash。核心判断由确定性引擎完成；`/api/assist/path` 在无 Key 时使用本地结构化模板，配置 Key 后由 GLM 起草第五条路径。演示可复现。

### 目录

```
.
├─ backend/
│  ├─ app/
│  │  ├─ data/scenario_major_transfer.json   # 转专业场景：4 分支 / 12 证据 / 5 角色 / 12 实验
│  │  ├─ engine.py                           # 情景引擎、匹配度、清晰度、实验、导出
│  │  ├─ main.py                             # REST API + 静态托管
│  │  ├─ db.py                               # SQLite
│  │  └─ models.py
│  ├─ selftest.py
│  └─ requirements.txt
├─ frontend/
│  ├─ src/components/                        # Landing / Intake / Cockpit / DecisionSpace(3D) / Theater / Failure / Experiments / Journal / Method
│  ├─ src/lib.ts
│  └─ src/api.ts
├─ docs/
├─ Dockerfile
└─ render.yaml
```

---

## 5.1 产品截图

| 首页：一份尚未定稿的剧本 | 3D 推演：五条已写，一条空白 |
| --- | --- |
| ![landing](docs/screenshots/landing_5_1440.png) | ![space](docs/screenshots/space_6_1440.png) |

| 驾驶舱：四条主路 + 一条你写的 | 写第 5 条：空白档案 |
| --- | --- |
| ![cockpit](docs/screenshots/cockpit_5_1440.png) | ![custom](docs/screenshots/custom_modal.png) |

| 评审速览：90 秒看懂 | AI 起稿：一句话变成假设 |
| --- | --- |
| ![judge](docs/screenshots/judge_brief.png) | ![ai](docs/screenshots/ai_draft.png) |

## 5.2 在线体验（评审期）

- 公网地址：https://consistent-troubleshooting-syndrome-undefined.trycloudflare.com
- 示例档案：https://consistent-troubleshooting-syndrome-undefined.trycloudflare.com/?demo=1
- 评审速览：右上角「评审速览」→ 90 秒看懂五个创新、技术底座与验证路径
- 3D 推演：进入示例档案 → 驾驶舱 → 3D 推演
- 第五条：驾驶舱底部空白档案卡「这条路由你写」→ 写进档案 → 3D 推演里出现第 6 条虚线路径

> 当前使用 Cloudflare 快速隧道，评审期有效；若链接失效，按 [docs/公网体验.md](docs/公网体验.md) 重启。长期稳定部署见 Dockerfile / render.yaml。

---

## 6. 快速开始

### 6.1 后端

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 6.2 前端（开发模式）

```powershell
cd frontend
npm install
npm run dev
```

访问 `http://127.0.0.1:5173`，API 自动代理到 `8000`。

### 6.3 生产构建

```powershell
cd frontend
npm run build
```

构建产物输出到 `backend/app/static`，由 FastAPI 在 `/` 托管。

访问：

- 首页：`http://127.0.0.1:8000`
- 示例决策稿：`http://127.0.0.1:8000/?demo=1`

### 6.4 环境变量

| 变量 | 说明 |
|---|---|
| `GLM_API_KEY` | 可选；不配置则使用离线规则模式 |
| `GLM_MODEL` | 默认 `glm-4-flash` |
| `DRAFT_DB` | 可选；SQLite 路径 |

---

## 7. 核心 API

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查 |
| GET | `/api/meta` | 元信息、示例 ID、LLM 状态 |
| POST | `/api/assist/path` | 把一句模糊想法整理成第五条路径草稿（可选 GLM；无 Key 用本地模板） |
| GET | `/api/demo?reset=true` | 加载/重置示例决策稿 |
| POST | `/api/decisions` | 创建决策稿 |
| GET | `/api/decisions/{id}` | 获取决策稿 |
| POST | `/api/decisions/{id}/theater` | 打开平行剧场 |
| POST | `/api/decisions/{id}/failure` | 打开退路分支 |
| GET | `/api/decisions/{id}/experiments?option_id=` | 获取实验 |
| POST | `/api/decisions/{id}/experiments/{exp_id}` | 完成实验，更新假设与版本 |
| POST | `/api/decisions/{id}/choose` | 落笔选择 |
| POST | `/api/decisions/{id}/custom` | 写入第 5/6 条自定义路径 |
| GET | `/api/decisions/{id}/export` | 导出 Markdown 决策稿 |

---

## 8. 示例场景：材料 → 计算机

- 4 条分支：材料考研 / 转 CS 就业 / 辅修双学位 / gap 项目
- 12 条证据：转专业政策、先修课、课程负担、招聘要求、校友去向、真实案例
- 6 条假设：每条带置信度与“什么会推翻它”
- 5 个角色：导师 / CS 招聘官 / 材料招聘官 / 父亲 / 未来的你
- 12 个实验：每个带成本、截止日期、验证信号
- 个性化匹配：默认画像 transfer 71；稳定型画像 stay 67

> 演示数据均标注“示例 / 公开政策”，不伪装成任何学校的实时统计。

---

## 9. 评测与可信度

- **决策清晰度**：假设验证 30% + 实验完成 30% + 证据覆盖 15% + 退路准备 15% + 选择清晰 10%
- **个性化匹配**：价值观权重 × 分支收益/代价，输出 0–100 匹配度与拆解
- **证据可追溯**：每条证据带来源、日期、置信度、适用范围
- **实验闭环**：支持/推翻/部分修正 → 假设置信度与版本更新
- **用户测试**：20 人前后测，衡量决策质量、假设识别、实验意愿（见 `docs/用户测试.md`）

---

## 10. 安全、伦理与边界

- 不预测未来，不替用户做决定
- 所有角色为模拟视角，不是事实
- 演示数据明确标注，不伪装真实统计
- 不收集真实密码、验证码、身份证等敏感信息
- 不替代专业咨询与心理支持
- 最终选择权始终在用户

---

## 11. TRAE 开发记录

本项目在 2026 TRAE AI 全国大学生创造力大赛期间，使用 TRAE 从 0 到 1 完成。

关键任务与 Session ID 见 `docs/TRAE_记录.md`；开发过程截图见 `docs/screenshots/`。

---

## 12. 路线图

- [x] 决策对象 + 转专业场景 + 驾驶舱
- [x] 平行剧场 + 证据溯源 + 反事实
- [x] 退路分支 + 实验场 + 决策日志
- [x] 方法与边界
- [ ] 第二个决策场景：考研 vs 就业
- [ ] 决策质量 6 维评分
- [ ] 20 人用户测试
- [x] 2:18 演示视频（公网链接：https://consistent-troubleshooting-syndrome-undefined.trycloudflare.com/video/weidinggao_demo.mp4）
- [x] 公网部署（Cloudflare 快速隧道）

---

> 大学没有彩排，但你可以先演一遍。
>
> ——《未定稿》
