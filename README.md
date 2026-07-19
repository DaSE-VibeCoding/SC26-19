# SC26-19
DaSE 2026 暑期学校 SC26-19 小组项目仓库。

# OpenGauge-web — HuggingFace 生态数据分析平台

## 一、背景介绍

Hugging Face 已成为全球最大的机器学习模型、数据集和 AI 应用托管平台，其生态内每天产生海量的开源资源。然而，面对如此庞大的生态，研究人员和开发者缺乏一个系统化的工具来量化分析多维度特征：哪些模型最受欢迎？哪些组织贡献最大？生态的开源开放程度如何？各领域的资源分布呈现怎样的趋势？

OpenGauge-web 正是为解决这些问题而设计。它是一个面向 Hugging Face 生态的全维度数据分析仪表板，通过接入 ClickHouse 中的 HF 生态全量快照数据，提供从宏观概览到微观详情的多层次分析能力。该项目旨在为 AI 研究人员、开源生态观察者和产业决策者提供数据驱动的生态洞察，帮助理解 Hugging Face 社区的发展态势与结构特征。

---

## 二、技术环境

### 技术栈

| 层级 | 技术选型 | 说明 |
|------|---------|------|
| 前端框架 | Vue 3（Composition API + `<script setup>`） | 响应式单页应用 |
| 构建工具 | Vite | 快速开发与生产构建 |
| UI 组件库 | Element Plus | 表格、分页、选择器等 |
| 可视化 | ECharts | 折线图、柱状图、桑基图、旭日图、瀑布图 |
| 后端框架 | Django 5.2 + Django REST Framework | RESTful API（不使用 ORM） |
| 应用服务器 | Gunicorn（3 workers, 120s 超时） | 生产环境 WSGI 部署 |
| 数据库 | ClickHouse（远程服务器） | 列式存储，22 张表，适合 OLAP 聚合查询 |
| 缓存 | SQLite（CacheEntry 元数据）+ FileBasedCache | 三层缓存架构 |
| 测试 | Playwright | E2E 页面功能自动化测试 |
| 部署 | Docker Compose + Nginx | 容器化双环境部署 |

### 部署架构

外部请求通过 Nginx 反向代理分发到容器集群：生产环境端口 9529，预发环境端口 9530。前端容器托管 Vue 3 构建产物，API 请求反向代理到后端容器；后端 Gunicorn 进程通过 clickhouse-driver 的 TCP 协议连接远程 ClickHouse 服务器。CI/CD 采用 GitHub Actions 自动构建 Docker 镜像并推送到阿里云 ACR，再由目标服务器拉取部署。

---

## 三、数据来源

数据来源于 Hugging Face 生态的每日全量爬取，存储在远程 ClickHouse 服务器（100.84.175.53:9005，数据库 OpenGauge）中。数据体系分为两大类：

### 快照表（当前状态）

记录每个实体的最新全量状态，用于累积排名和 KPI 统计：

| 表名 | 核心字段 |
|------|---------|
| hf_models | snapshot_date, id, author, pipeline_tag, downloads_all_time, likes, trending_score |
| hf_datasets | snapshot_date, id, author, downloads_all_time, likes, trending_score |
| hf_spaces | snapshot_date, id, author, sdk, likes, trending_score |
| hf_papers | snapshot_date, id, title, upvotes, num_comments |
| hf_users | snapshot_date, username, full_name, num_followers, num_models, ... |
| hf_posts | snapshot_date, slug, author, raw_content, num_comments, total_unique_impressions |

### 日增量表（时间序列）

记录每日的累积指标值，用于趋势分析和增量计算：

| 表名 | 核心字段 |
|------|---------|
| hf_models_metrics | date, id, downloads, downloads_all_time, likes, trending_score |
| hf_datasets_metrics | date, id, downloads, downloads_all_time, likes, trending_score |
| hf_spaces_metrics | date, id, likes, trending_score |
| hf_papers_metrics | date, id, upvotes, num_comments |

**注意**：`downloads_all_time` 和 `likes` 在增量表中是累积值（截至该日期的总量）。计算增量时通过 `max(累积值) - min(累积值)` 得到指定时间内的变化量。

---

## 四、功能详情

### 4.1 多页面仪表板（13 个页面）

| 页面 | 路由 | 主要功能 |
|------|------|---------|
| **总览 Overview** | `/` | 全局 KPI（模型/数据集/空间总数、日增量），6 条核心趋势线，7 日增量排行榜 |
| **模型 Models** | `/models` | 总量与日增量统计、下载/点赞趋势、累积+增量双模式排行榜、pipeline_tag 分布 |
| **数据集 Datasets** | `/datasets` | 总量与增量统计、下载/点赞趋势、排行榜、任务分类分布 |
| **空间 Spaces** | `/spaces` | 总量与增量统计、点赞趋势、排行榜、SDK 分布 |
| **论文 Papers** | `/papers` | 论文总量统计、点赞/评论趋势、排行榜 |
| **用户 Users** | `/users` | 用户/组织统计、关注者趋势、用户排行 |
| **帖子 Posts** | `/posts` | 社区帖子统计、曝光/评论趋势、帖子排行 |
| **月榜 ModelRank** | `/modelrank` | 月度模型排行榜，按月切换，展示每月 Top 模型及排名变化 |
| **开放度 Openness** | `/openness` | 多维度开放度评估体系（见 4.4 节） |
| **生态系统 Ecosystem** | `/ecosystem` | 生态关系可视化（见 4.5 节） |
| **仓库详情 RepoDetail** | `/repo/:type/:owner/:name` | 单个仓库详情、历史指标趋势、排名变化、关联仓库 |
| **文章 Articles** | `/articles` | 文章列表（规划中） |

### 4.2 通用页面布局

每个实体页面遵循统一的仪表板布局：

上方为页面标题与时间范围筛选栏（7d/30d/90d/全部）；接着是 KPI 指标卡片行，展示总量、本期增量、增长率与 delta 变化方向；中部为 ECharts 趋势折线图，支持按时间粒度切换；下方分为左右两栏，左栏为带分页和排序功能的排行榜，右栏为分布图（饼图或柱状图，按 pipeline_tag、SDK、任务分类等维度聚合）。

### 4.3 排行榜系统

排行榜支持两种数据模式：

- **累积模式（全部时间）**：基于快照表的当前累积值排序，反映实体的历史总影响力
- **增量模式（7d/30d/90d）**：基于日增量表计算指定时间内的变化量，反映实体的近期活跃度

增量排行榜采用**双 Delta** 设计：同时展示本周期的增量值和上一周期的增量值，用户可直观比较实体在不同周期的增长变化。排行榜支持服务端分页（`count() OVER()` + OFFSET）、多字段排序、Top 3 奖牌图标和百分比变化 Pill 徽章。

### 4.4 开放度评估体系（Openness）

开放度模块是平台的核心分析特色，从多个维度量化评估组织与地理区域的 AI 开源开放程度。该模块包含 9 个子视图：

| 子页面 | 功能描述 |
|--------|---------|
| **概览 OverviewTab** | 开放度全局统计指标与总体评分分布 |
| **象限图 QuadrantTab** | 以开放度得分 vs 资源总量绘制四象限散点图，识别领导者、潜力者、贡献者、待发展者 |
| **排行榜 RankTab** | 按开放度得分排序的组织/国家榜单 |
| **地区分布 RegionTab** | 按大洲/地理区域聚合的开放度分布与对比 |
| **中国分析 ChinaTab** | 中国组织的开放度专项分析 |
| **组织类型 OrgTypeTab** | 按企业/学术/个人等类型分类的开放度对比 |
| **L5 评分 L5RankTab** | 基于 5 级量表的细粒度开放度评分体系 |
| **矩阵视图 MatrixTab** | 多维度的交叉分析矩阵 |
| **网格视图 GridTab** | 支持下钻的数据网格展示 |

### 4.5 生态关系可视化（Ecosystem）

提供三种关系图，从不同视角呈现生态结构：

- **桑基图（Sankey）**：展示组织到模型、数据集到 Space 之间的资源流动关系，量化各环节的关联强度
- **旭日图（Sunburst）**：按领域层级展示资源分布，支持从大类到细粒度标签的逐层下钻
- **瀑布图（Waterfall）**：展示各分类对总量变化的贡献分解，直观呈现增减构成

### 4.6 仓库详情页（RepoDetail）

支持模型、数据集、Space 三种仓库类型的深度分析：

- 基本信息：作者、许可证、标签、pipeline_tag、SDK 类型等
- 指标趋势：下载量/点赞数的历史变化折线图
- 月度排名趋势：模型在月度排行榜中的排名变化曲线
- 关联仓库：基于相似度的相关模型/数据集推荐

### 4.7 API 架构

后端提供 50+ 个 RESTful API 端点，所有接口返回统一格式：

```json
{
  "code": 0,
  "data": { ... },
  "msg": "ok"
}
```

#### 核心端点分类

| 分类 | 数量 | 示例端点 |
|------|------|---------|
| 实体摘要 | 12 | `GET /api/models/summary/` |
| 趋势数据 | 10 | `GET /api/models/trend/?range=30d` |
| 排行榜 | 10 | `GET /api/models/rank/?order=likes&limit=50&page=1` |
| 增量排行榜 | 4 | `GET /api/models/rank/incremental/?range=7d` |
| 分布统计 | 6 | `GET /api/models/distribution/` |
| 仓库详情 | 4 | `GET /api/repo/model/:owner/:name/detail/` |
| 开放度 | 11 | `GET /api/openness/quadrant/` |
| 生态系统 | 3 | `GET /api/ecosystem/sankey/` |
| 全文搜索 | 1 | `GET /api/search/?q=llama` |
| 缓存管理 | 2 | `POST /api/cache/refresh/` |

### 4.8 三级缓存架构

| 级别 | 存储 | 典型响应时间 | 有效期 | 用途 |
|------|------|-------------|--------|------|
| 预热缓存 | SQLite CacheEntry | < 1ms | 永久（直到手动刷新） | 默认参数下的高频摘要和排行榜（约 66 个预计算 key） |
| 动态缓存 | FileBasedCache | < 5ms | 24 小时 | 非默认参数组合的查询结果（最多 1000 条目） |
| 实时查询 | ClickHouse TCP | 200ms ~ 15s | — | 仓库详情等个性化查询 |

服务器配置每日 7:17 的 cron 任务，自动刷新预热缓存并重启容器，确保数据新鲜度。

### 4.9 全文搜索

基于 SQLite FTS5 全文索引，为 Models/Datasets/Spaces 三类实体的前 5000 条高热度数据建立搜索索引，支持名称搜索、作者搜索以及按实体类型过滤。

### 4.10 通用组件库

前端拥有 24 个可复用 Vue 组件：

- **LeaderboardTable**：排行榜表格（深色表头、奖牌图标、分页、Pill 百分比徽章）
- **ActivityChart / TrendChart**：ECharts 折线趋势图
- **KpiCard**：KPI 指标卡片（含增长率和 delta 方向箭头）
- **HorizontalBarChart / StackedBarChart**：分布柱状图
- **SankeyChart / SunburstChart / WaterfallChart**：生态关系图
- **PageHeader / FilterBar**：页面标题与筛选栏
- **AsyncState**：异步加载/错误/重试状态包装
- **BubbleChart**：气泡散点图
- **StatCard / SummaryCardRow / MetricGroup**：统计展示卡片组
- **DetailModal / DetailDrawer / DetailModal**：详情弹窗
- **AppNavbar / AppSidebar**：导航栏与侧边栏
- **InfoTip**：信息提示
- **OrgTable**：组织信息表格
- **SpacesDetailModal / DatasetsDetailModal**：实体详情弹窗

---

## 五、项目成果

1. **完整的数据分析平台**：覆盖 HF 生态六大实体类型（模型、数据集、空间、论文、用户、帖子），13 个功能页面，50+ API 端点
2. **开放度评估体系**：多维度量化组织/地区 AI 开源程度，包含 9 个子视图的完整分析模块
3. **生态关系可视化**：桑基图、旭日图、瀑布图三种形式呈现生态内资源流动与层级结构
4. **双模式排行榜**：累积与增量排行并存，支持 7d/30d/90d 粒度的时间窗口切换和双 Delta 对比
5. **工业级缓存架构**：三级缓存体系，高频摘要查询响应 < 1ms，有效降低 ClickHouse 查询压力
6. **容器化生产部署**：Docker Compose + Nginx + Gunicorn，双环境（生产/预发）隔离，零停机 CI/CD
7. **每日自动数据刷新**：缓存预热 cron 任务保证数据每日更新
8. **全文搜索**：基于 SQLite FTS5 的 5000+ 高频实体快速搜索

---

## 六、使用说明

### 6.1 本地开发

#### 后端

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

配置文件 `backend/.env` 需包含 ClickHouse 连接信息：

```bash
CLICKHOUSE_HOST=100.84.175.53
CLICKHOUSE_PORT=9005
CLICKHOUSE_DATABASE=OpenGauge
CLICKHOUSE_USER=<username>
CLICKHOUSE_PASSWORD=<password>
CLICKHOUSE_MOCK_ON_FAIL=false
```

#### 前端

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

访问 http://localhost:5173/，前端通过 Vite 代理将 /api 请求转发到后端。

### 6.2 生产部署

项目采用 GitHub Actions 自动化 CI/CD 流水线：

```bash
# 推送到预发环境验证
git push origin dev
# -> 自动部署到 http://47.100.76.186:9530

# 验证通过后合并到生产
git checkout master
git merge dev --ff-only
git push origin master
# -> 自动部署到 http://47.100.76.186:9529
```

CI 流程：GitHub Actions 构建 Docker 镜像 -> 推送到阿里云 ACR -> SSH 到服务器 -> 拉取新镜像 -> 滚动重启容器 -> 数据库迁移 -> 健康检查。

### 6.3 E2E 测试

```bash
cd frontend
npx playwright test              # 无头模式运行
npx playwright test --ui         # UI 交互模式
npx playwright test --headed     # 有头浏览器模式
```

### 6.4 缓存与运维

```bash
# 手动刷新缓存
curl -X POST http://127.0.0.1:8000/api/cache/refresh/

# 查看缓存状态
curl http://127.0.0.1:8000/api/cache/status/

# Docker 环境
docker exec opengauge-backend python manage.py refresh_cache

# 健康检查
curl http://127.0.0.1:8000/api/health/
# 返回: {"code": 0, "data": {"status": "ok", "clickhouse": true}}
```

### 6.5 测试 ClickHouse 连接

```bash
cd backend
source .venv/bin/activate
DJANGO_SETTINGS_MODULE=config.settings python -c "
import django; django.setup()
from apps.stats.services.clickhouse import query
print(query('SELECT 1'))
"
```

---

## 七、项目结构

```
OpenGauge-web/
├── backend/                    # Django 后端
│   ├── config/                 # Django 配置（settings, urls, wsgi, asgi）
│   ├── apps/stats/             # 核心业务逻辑
│   │   ├── views/              # API 视图（按实体分类：models, datasets, spaces 等）
│   │   ├── services/           # ClickHouse 连接池、查询 SQL、缓存管理
│   │   ├── utils/              # 通用参数解析、统一响应格式
│   │   └── management/commands/# Django 管理命令
│   ├── manage.py
│   └── requirements.txt
├── frontend/                   # Vue 3 前端
│   ├── src/
│   │   ├── views/              # 13 个页面组件
│   │   ├── components/         # 24 个通用组件
│   │   ├── api/                # Axios HTTP 封装
│   │   ├── composables/        # 组合式函数（useAsyncData, useFormatNumber 等）
│   │   ├── router/             # Vue Router 路由
│   │   └── assets/             # 静态资源
│   ├── tests/                  # Playwright E2E 测试
│   └── playwright.config.js
├── scripts/                    # 部署脚本（update.sh, prewarm_cache.py 等）
├── nginx/                      # Nginx 配置
├── docker-compose.prod.yml     # 生产 Docker 编排
├── docs/                       # 补充文档
├── designs/                    # 设计稿（.pen 文件）
└── .github/workflows/          # CI/CD 流水线
```

---

## 八、相关文档

- [README.md](README.md) — 项目总览与快速开始
- [DESIGN.md](DESIGN.md) — 架构设计文档
- [LOCAL_DEV.md](LOCAL_DEV.md) — 本地开发环境指南
- [docs/cache-api.md](docs/cache-api.md) — 缓存体系文档
- [docs/ranking-module-guide.md](docs/ranking-module-guide.md) — 排行榜模块开发指南
- [docs/incremental-rank-api.md](docs/incremental-rank-api.md) — 增量排行 API 设计
- [docs/openness-schema-mapping.md](docs/openness-schema-mapping.md) — 开放度数据模型映射
- [docs/optimization-measurement-report.md](docs/optimization-measurement-report.md) — 性能优化报告

---

## 九、许可证

MIT License
