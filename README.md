# OpenGauge

DaSE 2026 暑期学校 Vibe Coding 实战——开源数据可视化（SC26-19）小组作品。

OpenGauge 是一个面向开放 AI 生态的数据分析与可视化平台。目前以 Hugging Face 为主要数据源，通过生态总览、趋势分析、增量排行、开放度评估和 ModelRank 等功能，帮助研究者与治理人员持续理解开放 AI 生态，也为开发者和企业进行模型观察与选型提供数据参考。

![OpenGauge 生态总览](docs/images/opengauge-overview.png)

## 核心功能

- 生态总览：集中呈现模型、数据集、Spaces、论文、用户与社区活动等指标。
- 趋势分析：观察模型等开放对象的规模、下载量和新增数量变化。
- 增量排行：基于时间窗口比较模型新增下载、点赞、PR、讨论与 Issue 等表现。
- 开放度评估：将大模型开放度分级评估方法转化为可交互的数据产品。
- ModelRank：将研究中的模型影响力评价方法落地为排行榜和分析界面。
- 全球与组织洞察：从地区、国家和组织类型等维度理解开放模型生态。

## 技术栈

- Vue 3（Composition API）
- Vite
- ECharts
- Axios
- Playwright

## 本地运行

环境要求：Node.js 18 或更高版本。

```bash
npm install
npm run dev
```

默认访问地址为 `http://localhost:5173`。

生产构建：

```bash
npm run build
```

前端通过 `/api` 访问数据服务。本仓库仅提交可公开的前端作品代码，不包含后端、数据库、采集程序、账号凭据及其他私密配置；完整数据功能需要接入兼容的 OpenGauge API。

## 项目结构

```text
src/
  api/          # 前端 API 请求封装
  components/   # 图表、指标卡、排行榜等通用组件
  composables/  # 异步状态与格式化逻辑
  router/       # 页面路由
  views/        # 生态总览及各分析页面
tests/          # Playwright 端到端测试
docs/images/    # 作品展示图片
```

## Vibe Coding 协作方式

团队负责提出问题、定义需求、设计数据与指标并验收结果，Codex 协助完成代码生成、调试、测试和界面迭代。项目在活动期间完成了数据分析链路的前端呈现，并把既有数据积累与研究方法组织成可演示、可复用的产品界面。

## 团队成员

- 张震
- 唐小卉
- 张桂晨
- 汪柔柔

华东师范大学数据科学与工程学院 · X-lab 开放实验室

## 数据与隐私说明

本仓库不包含密码、Token、数据库连接信息、真实环境变量或私有后端代码。`.env.example` 仅作为脱敏配置模板使用。

## 后续规划

OpenGauge 将从 Hugging Face 数据出发，逐步纳入更多与开放 AI 相关的数据源，持续服务开放 AI 科研、生态报告、治理分析与模型选型。
