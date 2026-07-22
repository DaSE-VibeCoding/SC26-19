import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { locale } from './useLocale'

const PAIRS = [
  ['OpenGauge Intelligence', 'OpenGauge 数据洞察'], ['Page filters', '页面筛选'],
  ['Dashboard Overview', '仪表盘概览'], ['Last 30 days', '最近 30 天'],
  ['Content Growth', '内容增长'], ['Community Activity', '社区活跃度'], ['Engagement Rate', '互动率'],
  ['Content Metrics', '内容指标'], ['Community Metrics', '社区指标'], ['Usage Metrics', '使用指标'],
  ['Live', '实时'], ['Platform Activity', '平台活动'], ['Content creation trends', '内容创建趋势'],
  ['Models', '模型'], ['Total Models', '模型总数'], ['Total Downloads', '总下载量'],
  ['Model growth over time', '模型增长趋势'], ['Models by task', '按任务划分的模型'],
  ['Model Incremental Ranking', '模型增量排行'], ['No distribution data', '暂无分布数据'],
  ['Datasets', '数据集'], ['Total Datasets', '数据集总数'], ['Dataset Growth Trend', '数据集增长趋势'],
  ['Datasets by Language', '按语言划分的数据集'], ['Dataset Incremental Ranking', '数据集增量排行'],
  ['Spaces', '空间'], ['Total Spaces', '空间总数'], ['Total Likes', '总点赞数'],
  ['Space Growth Trend', '空间增长趋势'], ['Spaces by SDK', '按 SDK 划分的空间'], ['Space Incremental Ranking', '空间增量排行'],
  ['Papers', '论文'], ['Explore research papers and academic contributions', '探索研究论文和学术贡献'],
  ['Total Papers', '论文总数'], ['Total UpVotes', 'UpVotes 总数'], ['Paper Growth Trend', '论文增长趋势'],
  ['Posts', '帖子'], ['Community discussions and announcements', '社区讨论和公告'],
  ['Total Posts', '帖子总数'], ['Total Comments', '评论总数'], ['New This Month', '本月新增'],
  ['Post Growth Trend', '帖子增长趋势'], ['Post Ranking', '帖子排行'],
  ['Users', '用户'], ['User activity and growth metrics', '用户活动和增长指标'], ['Total Users', '用户总数'],
  ['Organizations', '组织数'], ['User Growth Trend', '用户增长趋势'], ['User Ranking', '用户排行'],
  ['Articles', '文章'], ['Insights and analysis from the HuggingFace ecosystem', '来自 Hugging Face 生态的洞察与分析'],
  ['Open Model Assessment', '开源大模型分级评估'], ['Openness & Completeness Assessment across 870+ models', '覆盖 870+ 模型的开放性与完整性评估'],
  ['ModelRank Leaderboard', 'ModelRank 排行榜'], ['Ranked Models', '入榜模型'], ['Avg Score', '平均分'], ['Top Score', '最高分'],
  ['Rank', '排名'], ['Task', '任务'], ['Share', '占比'], ['Distribution', '分布'], ['Language', '语言'],
  ['Organization', '机构'], ['Type', '类型'], ['Country', '国家/地区'], ['Downloads', '下载量'], ['Likes', '点赞数'],
  ['Comments', '评论数'], ['Published', '发布时间'], ['Published At', '发布时间'], ['Published Date', '发布时间'],
  ['All', '全部'], ['Daily', '每日'], ['Weekly', '每周'], ['Monthly', '每月'], ['Clear', '清除'], ['Apply', '应用'],
  ['Retry', '重试'], ['View All', '查看全部'], ['Loading…', '加载中…'], ['Loading...', '加载中...'],
  ['No results found', '未找到结果'], ['No data', '暂无数据'], ['No representative models', '暂无代表模型'],
  ['Previous page', '上一页'], ['Next page', '下一页'], ['First page', '第一页'], ['Last page', '最后一页'],
  ['Related Repositories', '相关仓库'], ['Explore model lineage and repositories from the same author.', '探索模型谱系及同作者的其他仓库。'],
  ['Downstream Models', '下游模型'], ['Upstream Models', '上游模型'], ['Same Author', '同作者模型'],
  ['Derived models', '衍生模型'], ['Base models', '基础模型'], ['Other work', '其他作品'],
  ['Repository activity', '仓库活动'], ['Compare repository signals across the selected period.', '比较所选时间段内的仓库指标。'],
  ['Downloads Over Time', '下载量趋势'], ['Likes Over Time', '点赞趋势'], ['Discussions & PRs Over Time', '讨论与 PR 趋势'],
  ['Trending Score Over Time', '趋势分数变化'], ['ModelRank Trend', 'ModelRank 趋势'],
  ['Authors', '作者'], ['Published date', '发表日期'], ['Data date', '数据日期'], ['Summary', '摘要'],
  ['View on HuggingFace ↗', '在 Hugging Face 查看 ↗'], ['PDF Download', '下载 PDF'],
  ['Total Discussions', '讨论总数'], ['Pull Requests', '拉取请求'], ['Issues', '问题'], ['Monthly Rank', '月度排名'], ['Derivatives', '衍生模型数'],
  ['Openness Organization Ranking', '开放性机构排行'],
  ['Organizations ranked by model scale, engagement, and average openness indicators.', '按模型规模、互动度和平均开放性指标排列机构。'],
  ['Open-source Model World Map', '开源模型世界地图'], ['Models by country', '按国家/地区统计模型'],
  ['Countries', '国家/地区'], ['Avg O', '平均开放性'], ['Avg L', '平均完整性'], ['Country Ranking', '国家/地区排行'], ['Reset view', '重置视图'],
  ['Complete', '完整提供'], ['Partial', '部分提供'], ['Missing', '未提供'], ['Evidence links:', '证据链接：'],
  ['Search model or org', '搜索模型或机构'], ['Search models or organizations...', '搜索模型或机构...'],
  ['Previous', '上一页'], ['Next', '下一页'], ['Leaderboard', '排行榜'], ['Scoring', '评分口径'], ['Region', '区域'],
  ['Task Type', '任务类型'], ['Organization Type', '组织类型'], ['Sort', '排序'], ['Release Date', '发布时间'],
  ['Four-quadrant Bubble Chart', '四象限气泡图'], ['Quadrant model details', '四象限模型明细'],
  ['Model scale by region', '各地区模型规模'], ['Openness share by region', '各地区开放性占比'],
  ['Completeness distribution by region', '各地区完整性等级构成'], ['Representative organizations by type', '各类型代表机构'],
  ['Model', '模型'], ['Org', '机构'], ['Metric', '指标'], ['Completeness', '完整性'], ['Openness', '开放性'],
  ['Past 7 days', '过去 7 天'], ['Past 30 days', '过去 30 天'], ['Past 90 days', '过去 90 天'],
  ['By Downloads', '按下载量'], ['By New Downloads', '按新增下载量'], ['By Likes', '按点赞数'], ['By New Likes', '按新增点赞数'], ['By UpVotes', '按 UpVotes'],
  ['New Today', '今日新增'], ['New This Week', '本周新增'], ['New This Month', '本月新增'],
  ['30-day MA', '30 日均线'], ['Daily peak', '每日峰值'], ['30-day avg', '30 日均值'], ['Daily', '每日'],
  ['Model Count', '模型数'], ['Dataset Count', '数据集数'], ['Space Count', '空间数'], ['SDK categories', 'SDK 类别'], ['language categories', '语言类别'],
  ['Scale and High Levels', '规模与高层级'], ['Openness and Overall', '开放性与综合'],
  ['Total Chinese Models', '中国模型总数'], ['Chinese Organizations', '中国机构数'], ['Open Share', '开放性占比'],
  ['Models by Type', '各类型模型数量'], ['Openness and Completeness Share', '开放性与完整性占比'],
  ['Top Organizations', '头部机构'], ['Completeness Distribution', '完整性分布'], ['Openness Distribution', '开放性分布'], ['Task Distribution', '任务类型分布'],
  ['Level Matrix', '等级矩阵'], ['Quadrant Summary', '象限摘要'], ['Model Details', '模型明细'],
  ['Low Openness (O1)', '低开放性（O1）'], ['High Openness (O2-O3)', '高开放性（O2-O3）'],
  ['High Completeness', '高完整性'], ['Low Completeness', '低完整性'],
  ['Strict', '严格'], ['Lenient', '宽松'], ['Ascending', '升序'], ['Descending', '降序'],
  ['Model License', '模型许可证'], ['Code License', '代码许可证'], ['Data License', '数据许可证'],
  ['Detailed View', '详细视图'], ['Models by Task — Detailed View', '按任务划分模型——详细视图'], ['Datasets by Language — Detailed View', '按语言划分数据集——详细视图'], ['Spaces by SDK — Detailed View', '按 SDK 划分空间——详细视图'],
  ['No summary information available.', '暂无摘要信息。'], ['No related repositories found.', '暂无相关仓库。'],
  ['Metric', '指标'], ['Organization Type', '机构类型'], ['Task Type', '任务类型'], ['Grade', '等级'],
  ['Asc', '升序'], ['Desc', '降序'], ['Close', '关闭'],
  ['No evidence information', '暂无证据信息'], ['No scoring data', '暂无评分数据'], ['Loading scoring data...', '加载评分数据中...'],
  ['Completeness composition and representative models by region', '各地区完整性等级构成与代表模型'],
  ['Combine completeness composition and representative regional models in one panel for easier comparison.', '把等级构成和地区代表模型放进同一个面板里，便于横向比较和连续阅读。'],
  ['Representative Organizations by Type', '各类型代表机构'], ['Openness and Completeness Proportions', '开放性与完整性占比'],
  ['Quadrant Model Details', '四象限模型明细'], ['The table follows the quadrant order in the bubble chart for easy comparison.', '表格顺序与上方气泡图象限保持一致，便于上下对照查看。'],
  ['L1 Open Deployment', 'L1 开放部署级'], ['L2 Model Understanding', 'L2 模型理解级'], ['L3 Training Disclosure', 'L3 训练公开级'],
  ['L4 Model Verification', 'L4 模型验证级'], ['L5 Full-chain Open Source', 'L5 全链开源级'], ['O Licenses', 'O 许可证'],
  ['Code License', '代码许可证'], ['Data License', '数据许可证'], ['Model License', '模型许可证'],
  ['Past 7 Days', '过去7天'], ['Past 30 Days', '过去30天'], ['Past 90 Days', '过去90天'],
  ['No evidence available', '暂无证据信息'], ['Open-source model footprint by country, organization, openness and completeness.', '按国家、机构、开放性与完整性展示开源模型分布。'],
  ['Overview', '总览'], ['Main Overview', '主榜总览'], ['China Organizations', '中国机构'], ['Region Comparison', '地区对比'], ['Quadrant Analysis', '四象限分析'],
  ['Total Organizations', '总机构数'], ['Total Model Count', '总模型数'], ['High Completeness Count', '高完整性数量'], ['High Openness Share', '高开放占比'], ['L3-L5 Count', 'L3-L5数量'],
  ['Highest Openness Level', '最高开放等级'], ['O2-O3 Share', 'O2-O3占比'], ['Followers', '关注者'], ['Score', '分数'], ['Trend', '趋势'],
  ['New Models', '新增模型'], ['New Datasets', '新增数据集'], ['New Spaces', '新增空间'], ['New Downloads', '新增下载量'], ['New Likes', '新增点赞数'],
  ['New D/L Ratio', '新增下载比率'], ['New Likes Ratio', '新增点赞比率'], ['By Comments', '按评论数'], ['By Views', '按浏览量'],
  ['By Score', '按分数'], ['By Event Value', '按事件值'], ['By Derivatives', '按衍生模型数'],
  ['All Organizations', '全部组织'], ['All Regions', '全部区域'], ['All Tasks', '全部任务'], ['Select month...', '选择月份...'],
  ['20 per page', '20条/页'], ['50 per page', '50条/页'], ['100 per page', '100条/页'],
  ['Active Users', '活跃用户'], ['API Calls', 'API 调用'], ['Bandwidth', '带宽'], ['Discussions', '讨论'], ['Requests/sec', '每秒请求数'], ['Storage Used', '已用存储'],
  ['United States', '美国'], ['Europe', '欧洲'], ['China', '中国'], ['Other Regions', '其他区域'], ['Organization Name', '组织名称'], ['Model Name', '模型名称'],
  ['Low Completeness × Low Openness', '低完整 × 低开放'], ['Low Completeness × High Openness', '低完整 × 高开放'],
  ['High Completeness × Low Openness', '高完整 × 低开放'], ['High Completeness × High Openness', '高完整 × 高开放'],
  ['Detailed Scoring', '详细评分'], ['Ranking Data', '排行数据'], ['Region', '地区'],
  ['Evidence links:', '证据链接:'], ['No scoring data', '暂无评分数据'],
  ['Previous page', '上一页'], ['Next page', '下一页'],
  ['to', '至'], ['etc.', '等'],
]

const maps = {
  en: new Map(PAIRS.flatMap(([en, zh]) => [[en, en], [zh, en]])),
  zh: new Map(PAIRS.flatMap(([en, zh]) => [[en, zh], [zh, zh]])),
}

export function translateLocaleText(value) {
  const text = String(value || '').trim()
  if (!text) return null
  const exact = maps[locale.value].get(text)
  if (exact) return exact
  const decorated = text.match(/^([^\p{L}\p{N}]*)(.+)$/u)
  if (decorated) {
    const translatedCore = maps[locale.value].get(decorated[2].trim())
    if (translatedCore) return `${decorated[1]}${translatedCore}`
  }
  const colon = text.match(/^([^:：]+)([:：])(.*)$/)
  if (colon) {
    const translatedPrefix = maps[locale.value].get(colon[1].trim())
    if (translatedPrefix) return `${translatedPrefix}${locale.value === 'zh' ? '：' : ': '}${colon[3].trim()}`
  }
  const parenthetical = text.match(/^(.+?)\s*[（(]([^）)]+)[）)]$/)
  if (parenthetical) {
    const translatedPrefix = maps[locale.value].get(parenthetical[1].trim())
    if (translatedPrefix) return `${translatedPrefix} (${parenthetical[2]})`
  }
  return null
}

function scan(root = document.body) {
  if (!root) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node
  while ((node = walker.nextNode())) {
    if (['SCRIPT', 'STYLE'].includes(node.parentElement?.tagName)) continue
    const next = translateLocaleText(node.nodeValue)
    if (next && node.nodeValue.trim() !== next) node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), next)
  }
  const elements = root.nodeType === 1 ? [root, ...root.querySelectorAll('*')] : [...document.querySelectorAll('*')]
  for (const element of elements) {
    for (const attr of ['placeholder', 'title', 'aria-label']) {
      const value = element.getAttribute?.(attr)
      const next = translateLocaleText(value)
      if (next && next !== value) element.setAttribute(attr, next)
    }
  }
}

export function useDomLocale() {
  let observer
  let queued = false
  const schedule = () => {
    if (queued) return
    queued = true
    queueMicrotask(() => { queued = false; scan() })
  }
  onMounted(() => {
    scan()
    observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
  })
  watch(locale, async () => { await nextTick(); scan() })
  onBeforeUnmount(() => observer?.disconnect())
}
