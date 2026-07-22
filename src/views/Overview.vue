<template>
  <main class="overview-board">
    <AsyncState :loading="dashboardState.loading.value" :error="dashboardState.error.value" @retry="loadDashboard">
      <section class="overview-layout">
        <article class="board-card headline-metrics headline-metrics--warm">
          <div class="section-heading"><span class="line-icon">↗</span><h2>{{ t('Models Interaction Today', '今日模型交互榜') }}</h2></div>
          <div class="interaction-rankings interaction-rankings--models">
            <section v-for="list in modelInteractionLists" :key="list.key" class="mini-rank-list">
              <h3>{{ list.label }}</h3>
              <div class="mini-rank-head"><span>#</span><strong>{{ t('Model', '模型') }}</strong><b>{{ list.metric }}</b></div>
              <button v-for="row in list.rows" :key="`${list.key}-${row.id || row.name}`" type="button" class="mini-rank-row" @click="openRepo(row, 'models')">
                <span>{{ row.rank }}</span>
                <strong>{{ repoLabel(row) }}</strong>
                <b>{{ formatCompact(row.value) }}</b>
              </button>
            </section>
          </div>
        </article>

        <header class="board-card overview-title">
          <h1>{{ t('OpenGauge Overview', 'OpenGauge 全景概览') }}</h1>
        </header>

        <article class="board-card headline-metrics headline-metrics--cool">
          <div class="section-heading"><span class="line-icon">◇</span><h2>{{ t('Datasets Recommendation Today', '今日数据集推荐') }}</h2></div>
          <div class="interaction-rankings interaction-rankings--datasets">
            <section v-for="list in datasetInteractionLists" :key="list.key" class="mini-rank-list">
              <h3>{{ list.label }}</h3>
              <div class="mini-rank-head"><span>#</span><strong>{{ t('Dataset', '数据集') }}</strong><b>{{ list.metric }}</b></div>
              <button v-for="row in list.rows" :key="`${list.key}-${row.id || row.name}`" type="button" class="mini-rank-row" @click="openRepo(row, 'datasets')">
                <span>{{ row.rank }}</span>
                <strong>{{ repoLabel(row) }}</strong>
                <b>{{ formatCompact(row.value) }}</b>
              </button>
            </section>
          </div>
        </article>

        <router-link v-for="card in primaryCards" :key="card.to" :to="card.to" class="board-card primary-card" :class="card.className">
          <div class="section-heading"><span class="line-icon">{{ card.icon }}</span><h2>{{ card.label }}</h2></div>
          <div class="primary-total"><strong>{{ card.total }}</strong><span>{{ card.unit }}</span></div>
          <div class="primary-metrics"><div v-for="metric in card.metrics" :key="metric.label"><span>{{ metric.label }}</span><strong>{{ metric.value }}</strong></div></div>
        </router-link>

        <article class="board-card beyond-card">
          <div class="section-heading"><span class="line-icon">⌘</span><h2>{{ t('Beyond models', '模型之外') }}</h2></div>
          <div class="beyond-grid">
            <router-link v-for="item in ecosystemItems" :key="item.to" :to="item.to" :class="`accent-${item.accent}`">
              <span class="tile-icon">{{ item.icon }}</span>
              <div class="tile-copy"><strong>{{ item.label }}</strong><small>{{ item.meta }}</small><b>{{ item.value }}</b><em>{{ item.signal }}</em></div>
              <span class="spark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </router-link>
          </div>
        </article>

        <article class="board-card footprint-card">
          <div class="section-heading"><span class="line-icon">◎</span><h2>{{ t('Global footprint & countries', '全球分布与国家') }}</h2></div>
          <div class="footprint-body">
            <div class="map-side">
              <div class="map-kpis">
                <div><span>{{ t('Models', '模型') }}</span><strong>{{ formatNumber(geo.summary?.total_models) }}</strong></div>
                <div><span>{{ t('Organizations', '机构') }}</span><strong>{{ formatNumber(geo.summary?.orgs) }}</strong></div>
                <div><span>{{ t('Avg open', '平均开放') }}</span><strong>{{ score(geo.summary?.avg_openness) }}</strong></div>
              </div>
              <OpennessWorldMap class="overview-map" :summary="geo.summary || {}" :countries="geo.countries || []" :height="250" :map-zoom="1.2" :map-top="6" :map-bottom="4" />
              <div class="map-legend"><span>{{ t('Low', '低') }}</span><i></i><span>{{ t('High', '高') }}</span></div>
            </div>
            <div class="country-table">
              <div class="country-title"><strong>{{ t('Top countries by model count', '模型数量领先国家') }}</strong></div>
              <div class="country-head"><span>#</span><span>{{ t('Country', '国家') }}</span><span>{{ t('Models', '模型') }}</span></div>
              <div class="country-scroll">
                <router-link v-for="(country, index) in topCountries" :key="country.country" to="/openness">
                  <span>{{ index + 1 }}</span><strong>{{ country.country }}</strong><b>{{ formatNumber(country.models) }}</b>
                </router-link>
              </div>
              <router-link class="view-all" to="/openness">{{ t('View all 68 countries', '查看全部 68 个国家') }} →</router-link>
            </div>
          </div>
        </article>

        <article class="board-card matrix-card">
          <div class="matrix-heading"><div class="matrix-title"><span class="line-icon">◇</span><div><strong>{{ t('Openness × Completeness', '开放性 × 完整性') }}</strong></div></div><small>{{ t('Count / share', '数量 / 占比') }}</small></div>
          <div v-if="matrix.l_levels?.length" class="level-matrix" :style="{ gridTemplateColumns: `64px repeat(${matrix.l_levels.length}, 1fr)` }">
            <span class="matrix-corner"></span><strong v-for="level in matrix.l_levels" :key="level">{{ level }}</strong>
            <template v-for="openLevel in matrix.o_levels" :key="openLevel"><strong class="matrix-row-label">{{ openLevel }}</strong><span v-for="level in matrix.l_levels" :key="`${openLevel}-${level}`" :style="matrixStyle(level, openLevel)"><b>{{ matrixCell(level, openLevel).count }}</b><small>{{ matrixShare(level, openLevel) }}</small></span></template>
          </div>
        </article>

        <article v-for="(chart, index) in trendCharts" :key="chart.key" class="board-card trend-card" :class="`trend-card--${index + 1}`" :style="{ '--series-color': chart.color }">
          <div class="trend-heading"><div><span class="line-icon">{{ chart.icon }}</span><strong>{{ chart.label }}</strong></div><b>{{ chart.latest }}</b></div>
          <ActivityChart class="overview-trend" title="" :tabs="[]" :data="chart.data" xKey="date" :yKeys="['count_ma']" :seriesNames="['30-day MA']" :seriesColors="[chart.color]" :lineWidths="[2.3]" :height="88" />
        </article>
      </section>
    </AsyncState>
  </main>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import ActivityChart from '../components/ActivityChart.vue'
import AsyncState from '../components/AsyncState.vue'
import OpennessWorldMap from '../components/OpennessWorldMap.vue'
import { getDatasetsSummary, getDatasetsTrend, getModelRank, getModelsOpennessGeo, getModelsSummary, getModelsTrend, getOpennessMatrix, getOverviewInteractionRankings, getOverviewSummary, getPapersSummary, getPapersTrend, getPostsSummary, getSpacesSummary, getSpacesTrend, getUsersSummary } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'
import { useLocale } from '../composables/useLocale'

const { t } = useLocale()
const router = useRouter()
async function safe(request, fallback = {}) { try { return await request() || fallback } catch { return fallback } }

const dashboardState = useAsyncData(async () => {
  const [overview, interactionRankings, modelsTrend, datasetsTrend, spacesTrend, papersTrend, models, datasets, spaces, papers, posts, users, geo, matrix, modelRank] = await Promise.all([
    safe(getOverviewSummary),
    safe(getOverviewInteractionRankings, {}),
    safe(() => getModelsTrend({ granularity: 'daily' }), []),
    safe(() => getDatasetsTrend({ granularity: 'daily' }), []),
    safe(() => getSpacesTrend({ granularity: 'daily' }), []),
    safe(() => getPapersTrend(), []),
    safe(() => getModelsSummary({ granularity: 'weekly' })), safe(() => getDatasetsSummary({ granularity: 'weekly' })), safe(() => getSpacesSummary({ granularity: 'weekly' })), safe(getPapersSummary), safe(getPostsSummary), safe(getUsersSummary),
    safe(getModelsOpennessGeo, { summary: {}, countries: [] }), safe(getOpennessMatrix, { l_levels: [], o_levels: [], matrix: [] }), safe(() => getModelRank({ sort_by: 'score_normalized', page: 1, page_size: 1 }), { rows: [], total: 0 }),
  ])
  return {
    overview,
    interactionRankings,
    growthTrends: {
      models: normalizeGrowthTrend(modelsTrend),
      datasets: normalizeGrowthTrend(datasetsTrend),
      spaces: normalizeGrowthTrend(spacesTrend),
      papers: normalizeGrowthTrend(papersTrend, 't'),
    },
    models,
    datasets,
    spaces,
    papers,
    posts,
    users,
    geo,
    matrix,
    modelRank,
  }
}, { default: {} })

const data = computed(() => dashboardState.data.value || {})
const overview = computed(() => data.value.overview || {})
const growthTrends = computed(() => data.value.growthTrends || {})
const models = computed(() => data.value.models || {})
const datasets = computed(() => data.value.datasets || {})
const spaces = computed(() => data.value.spaces || {})
const papers = computed(() => data.value.papers || {})
const posts = computed(() => data.value.posts || {})
const users = computed(() => data.value.users || {})
const geo = computed(() => data.value.geo || {})
const matrix = computed(() => data.value.matrix || {})
const modelRank = computed(() => data.value.modelRank || {})
const interactionRankings = computed(() => data.value.interactionRankings || {})
const topCountries = computed(() => [...(geo.value.countries || [])].sort((a, b) => Number(b.models || 0) - Number(a.models || 0)))
const contentTotal = computed(() =>
  sumNumbers(
    models.value.total || overview.value.models,
    datasets.value.total || overview.value.datasets,
    spaces.value.total || overview.value.spaces,
    papers.value.total || overview.value.papers,
    posts.value.total || overview.value.posts,
  )
)
const modelInteractionLists = computed(() => [
  { key: 'prs', label: t('Top 5 by PRs', '按 PR 数 Top 5'), metric: 'PRs', rows: interactionRankings.value.model_prs || [] },
  { key: 'discussions', label: t('Top 5 by Discussions', '按讨论数 Top 5'), metric: t('Discussions', '讨论'), rows: interactionRankings.value.model_discussions || [] },
  { key: 'issues', label: t('Top 5 by Issues', '按 Issues 数 Top 5'), metric: 'Issues', rows: interactionRankings.value.model_issues || [] },
])
const datasetInteractionLists = computed(() => [
  { key: 'downloads', label: t('Top 5 by Downloads', '按下载量 Top 5'), metric: t('Downloads', '下载量'), rows: interactionRankings.value.dataset_downloads || [] },
  { key: 'likes', label: t('Top 5 by Likes', '按点赞数 Top 5'), metric: t('Likes', '点赞'), rows: interactionRankings.value.dataset_likes || [] },
])

const primaryCards = computed(() => [
  { to: '/models', className: 'models-card', icon: '🤖', label: t('Model ecosystem', '模型生态'), total: formatNumber(models.value.total || overview.value.models), unit: t('models', '个模型'), metrics: [{ label: t('Downloads', '下载量'), value: formatCompact(models.value.downloads) }, { label: t('New', '新增'), value: signedValue(models.value.new_in_range) }, { label: 'ModelRank', value: formatNumber(modelRank.value.total) }] },
  { to: '/datasets', className: 'datasets-card', icon: '📦', label: t('Dataset ecosystem', '数据集生态'), total: formatNumber(datasets.value.total || overview.value.datasets), unit: t('datasets', '个数据集'), metrics: [{ label: t('Downloads', '下载量'), value: formatCompact(datasets.value.downloads) }, { label: t('New', '新增'), value: signedValue(datasets.value.new_in_range) }, { label: t('Share', '占比'), value: contentShare(datasets.value.total || overview.value.datasets) }] },
])
const ecosystemItems = computed(() => [
  { to: '/spaces', icon: '🚀', accent: 'orange', label: t('Spaces', '空间'), value: formatNumber(spaces.value.total || overview.value.spaces), signal: `${t('Likes', '点赞')} ${formatCompact(spaces.value.likes)}`, meta: t('Collaborative AI apps and demos', '协作式 AI 应用与演示') },
  { to: '/papers', icon: '📄', accent: 'purple', label: t('Papers', '论文'), value: formatNumber(papers.value.total || overview.value.papers), signal: `${t('Upvotes', '赞同')} ${formatCompact(papers.value.upvotes || overview.value.comments)}`, meta: t('Research papers and reports', '研究论文与报告') },
  { to: '/posts', icon: '💬', accent: 'pink', label: t('Posts', '帖子'), value: formatNumber(posts.value.total || overview.value.posts), signal: `${t('Comments', '评论')} ${formatCompact(posts.value.comments)}`, meta: t('Community posts and discussions', '社区帖子与讨论') },
  { to: '/users', icon: '👥', accent: 'blue', label: t('Users', '用户'), value: formatNumber(users.value.total || overview.value.users), signal: `${t('Orgs', '组织')} ${formatNumber(users.value.orgs || overview.value.orgs)}`, meta: t('Creators and organizations', '创作者与组织') },
])
const trendCharts = computed(() => [
  { key: 'models', icon: '🤖', label: t('Models', '模型'), color: '#e8662f', data: growthTrends.value.models || [], latest: latestTrendValue('models') },
  { key: 'datasets', icon: '📦', label: t('Datasets', '数据集'), color: '#26a66f', data: growthTrends.value.datasets || [], latest: latestTrendValue('datasets') },
  { key: 'spaces', icon: '🚀', label: t('Spaces', '空间'), color: '#7b63c6', data: growthTrends.value.spaces || [], latest: latestTrendValue('spaces') },
  { key: 'papers', icon: '📄', label: t('Papers', '论文'), color: '#b78f72', data: growthTrends.value.papers || [], latest: latestTrendValue('papers') },
])

function repoLabel(row) {
  const value = String(row?.name || row?.id || '—')
  return value.includes('/') ? value.split('/').slice(-1)[0] : value
}
function repoRoute(row, type) {
  const rawId = String(row?.id || row?.name || '')
  const author = row?.author
  if (rawId.includes('/')) {
    if (author && rawId.startsWith(`${author}/`)) {
      return `/repo/${type}/${author}/${rawId.slice(author.length + 1)}`
    }
    const parts = rawId.split('/')
    return `/repo/${type}/${parts[0]}/${parts.slice(1).join('/')}`
  }
  if (author && rawId) return `/repo/${type}/${author}/${rawId}`
  return ''
}
function openRepo(row, type) {
  const to = repoRoute(row, type)
  if (to) router.push(to)
}
function loadDashboard() { dashboardState.execute() }
function normalizeGrowthTrend(rows = [], xKey = 'date') {
  const normalized = rows
    .map(row => ({
      date: String(row[xKey] || row.date || row.t || '').slice(0, 10),
      count: Number(row.count || 0),
    }))
    .filter(row => row.date >= '2022-03-01' && row.date <= '2026-07-31')
    .sort((a, b) => a.date.localeCompare(b.date))

  const firstActive = normalized.findIndex(row => Number(row.count || 0) > 0)
  if (firstActive >= 0) {
    const localTail = normalized
      .slice(firstActive + 1, firstActive + 61)
      .map(row => Number(row.count || 0))
      .filter(value => value > 0)
      .sort((a, b) => a - b)
    const localMedian = localTail.length ? localTail[Math.floor(localTail.length / 2)] : 0
    if (localMedian && normalized[firstActive].count > Math.max(localMedian * 6, localMedian + 1000)) {
      normalized[firstActive] = { ...normalized[firstActive], count: null }
    }
  }

  return normalized.map((row, index) => {
    const start = Math.max(0, index - 29)
    const window = normalized.slice(start, index + 1).filter(item => item.count != null)
    const countMa = window.length
      ? window.reduce((sum, item) => sum + Number(item.count || 0), 0) / window.length
      : null
    return { ...row, count_ma: countMa == null ? null : Math.round(countMa) }
  })
}
function latestTrendValue(key) { const row = [...(growthTrends.value[key] || [])].reverse().find(item => Number(item.count_ma || item.count || 0) > 0); return row ? formatNumber(row.count_ma || row.count) : '—' }
function sumNumbers(...values) { return values.reduce((sum, value) => sum + Number(value || 0), 0) }
function formatCompact(value) { const number = Number(value || 0); return number ? new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(number) : '—' }
function signedValue(value) { return value == null ? '—' : `+${formatNumber(value)}` }
function contentShare(value) { const total = Number(overview.value.content_total || contentTotal.value || 0); return total ? `${((Number(value || 0) / total) * 100).toFixed(1)}%` : '—' }
function score(value) { return value == null ? '—' : Number(value).toFixed(2) }
function matrixCell(level, openLevel) { return matrix.value.matrix?.find(cell => cell.l === level && cell.o === openLevel) || { count: 0, ratio: 0 } }
function matrixShare(level, openLevel) { return `${(Number(matrixCell(level, openLevel).ratio || 0) * 100).toFixed(1)}%` }
function matrixStyle(level, openLevel) { const ratio = Math.min(Number(matrixCell(level, openLevel).ratio || 0), .55); return { background: `rgba(232, 148, 84, ${.05 + ratio * 1.35})` } }
onMounted(loadDashboard)
</script>

<style scoped>
.overview-board {
  box-sizing: border-box;
  width: calc(100vw - 48px);
  max-width: none;
  margin: 0 auto;
  padding: 10px 0 14px;
  height: calc(100vh - 64px);
  color: #171717;
}
.overview-layout {
  display: grid;
  grid-template-columns: repeat(100, minmax(0, 1fr));
  grid-template-rows:
    minmax(164px, 0.94fr)
    minmax(168px, 0.72fr)
    minmax(36px, 0.22fr)
    minmax(312px, 1.7fr)
    minmax(150px, 1fr);
  gap: 14px;
  height: calc(100vh - 88px);
  min-height: 0;
}
.board-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid #e8e0d5;
  border-radius: 14px;
  background: #fcfaf6;
  box-shadow: 0 8px 22px rgba(57, 42, 25, 0.035);
  color: #171717;
  text-decoration: none;
}
.headline-metrics {
  display: flex;
  flex-direction: column;
  grid-row: 1;
  padding: 14px 18px 16px;
}
.headline-metrics--warm { grid-column: 1 / 36; }
.overview-title {
  display: flex;
  position: relative;
  grid-column: 36 / 66;
  grid-row: 1;
  align-items: center;
  justify-content: center;
  border: 2px solid #d06f32;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(255, 247, 236, 0.98)),
    linear-gradient(135deg, rgba(255, 90, 31, 0.16), rgba(255, 198, 132, 0.08) 48%, rgba(38, 29, 21, 0.04));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.88),
    inset 0 -18px 30px rgba(255, 120, 45, 0.08),
    0 12px 28px rgba(91, 55, 25, 0.09);
  text-align: center;
}
.overview-title::before,
.overview-title::after {
  position: absolute;
  left: 28px;
  right: 28px;
  content: '';
  pointer-events: none;
}
.overview-title::before {
  top: 12px;
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent, rgba(255, 90, 31, 0.82) 18%, #d06f32 50%, rgba(255, 90, 31, 0.82) 82%, transparent);
}
.overview-title::after {
  bottom: 13px;
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent, rgba(23, 23, 23, 0.32) 18%, #ff5a1f 50%, rgba(23, 23, 23, 0.32) 82%, transparent);
}
.overview-title h1 {
  position: relative;
  margin: 0;
  padding: 0 38px;
  color: #17110d;
  font-family: "Bodoni 72", "Didot", "Playfair Display", Georgia, var(--font-display), serif;
  font-size: clamp(42px, 3.15vw, 54px);
  font-weight: 800;
  letter-spacing: 0;
  line-height: 1;
  text-shadow: 0 1px 0 #fffaf2, 0 8px 18px rgba(196, 97, 42, 0.18);
  white-space: nowrap;
}
.overview-title h1::before,
.overview-title h1::after {
  position: absolute;
  top: 50%;
  color: #d06f32;
  font-family: "Bodoni 72", "Didot", "Playfair Display", Georgia, serif;
  font-size: 0.82em;
  font-weight: 700;
  line-height: 1;
  transform: translateY(-50%);
}
.overview-title h1::before {
  left: 0;
  content: '「';
}
.overview-title h1::after {
  right: 0;
  content: '」';
}
.headline-metrics--cool { grid-column: 66 / 101; }
.section-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}
.section-heading h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.15;
}
.line-icon,
.tile-icon {
  display: inline-grid;
  place-items: center;
  border: 1.6px solid currentColor;
  border-radius: 9px;
  color: #ff5a1f;
  line-height: 1;
}
.line-icon {
  width: 26px;
  height: 26px;
  flex: 0 0 26px;
  font-size: 16px;
  font-weight: 800;
}
.headline-metrics--cool .line-icon,
.beyond-card .line-icon,
.spaces-card .line-icon { color: #6a5bd0; }
.interaction-rankings {
  display: grid;
  flex: 1;
  min-height: 0;
  gap: 12px;
  margin-top: 10px;
  padding-bottom: 2px;
}
.interaction-rankings--models { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.interaction-rankings--datasets { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mini-rank-list {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  gap: 3px;
  padding-left: 12px;
  border-left: 1px solid #eee5da;
}
.mini-rank-list:first-child {
  padding-left: 0;
  border-left: 0;
}
.mini-rank-list h3 {
  overflow: hidden;
  margin: 0;
  color: #6b6762;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.15;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mini-rank-head {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  align-items: center;
  min-height: 18px;
  gap: 6px;
  padding-bottom: 2px;
  border-bottom: 1px solid rgba(207, 122, 61, 0.22);
  color: #9a8f84;
  font-size: 10.5px;
  font-weight: 850;
  line-height: 1.35;
  text-transform: uppercase;
}
.mini-rank-head strong,
.mini-rank-head b {
  overflow: hidden;
  color: #7a7066;
  font-size: inherit;
  font-weight: inherit;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mini-rank-head b { text-align: right; }
.mini-rank-row {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  align-items: center;
  min-height: 19px;
  padding: 0;
  gap: 6px;
  border: 0;
  border-bottom: 1px solid rgba(232, 224, 213, 0.68);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.mini-rank-row:last-child { border-bottom: 0; }
.mini-rank-row span {
  color: #9a8f84;
  font-size: 11px;
  font-weight: 800;
}
.mini-rank-row strong {
  overflow: hidden;
  color: #171717;
  font-size: 12px;
  font-weight: 750;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mini-rank-row b {
  color: #c35f2b;
  font-size: 12px;
  font-weight: 850;
  line-height: 1;
}
.mini-rank-row:hover strong,
.mini-rank-row:focus-visible strong { color: #ff5a1f; }
.mini-rank-row:focus-visible {
  outline: 2px solid rgba(255, 90, 31, 0.35);
  outline-offset: 2px;
  border-radius: 6px;
}
.headline-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  flex: 1;
  align-items: center;
  margin-top: 14px;
}
.headline-grid > div {
  min-width: 0;
  padding: 0 22px;
  border-right: 1px solid #eee5da;
}
.headline-grid > div:first-child { padding-left: 0; }
.headline-grid > div:last-child { padding-right: 0; border-right: 0; }
.headline-grid span,
.headline-grid small {
  display: block;
  overflow: hidden;
  color: #6b6762;
  font-size: 12px;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.headline-grid strong {
  display: block;
  margin: 6px 0 5px;
  font-size: 25px;
  font-weight: 750;
  line-height: 1;
}
.primary-card {
  display: flex;
  flex-direction: column;
  grid-row: 2;
  padding: 22px 26px 18px;
}
.models-card { grid-column: 1 / 29; }
.datasets-card { grid-column: 29 / 57; }
.models-card .line-icon { color: #ff5a1f; }
.datasets-card .line-icon { color: #10a86a; }
.primary-total {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 18px 0 12px;
}
.primary-total strong {
  font-family: var(--font-display);
  font-size: clamp(38px, 2.75vw, 44px);
  font-weight: 500;
  line-height: 0.9;
}
.primary-total span {
  color: #6b6762;
  font-size: 12px;
}
.primary-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: auto;
  padding-top: 13px;
  border-top: 1px solid #eee5da;
}
.primary-metrics div {
  min-width: 0;
  padding: 0 22px;
  border-right: 1px solid #eee5da;
}
.primary-metrics div:first-child { padding-left: 0; }
.primary-metrics div:last-child { padding-right: 0; border-right: 0; }
.primary-metrics span {
  display: block;
  color: #6b6762;
  font-size: 12px;
}
.primary-metrics strong {
  display: block;
  margin-top: 7px;
  font-size: 19px;
  font-weight: 750;
  line-height: 1;
}
.beyond-card {
  display: flex;
  flex-direction: column;
  grid-column: 57 / 101;
  grid-row: 2 / 4;
  padding: 18px 22px;
}
.beyond-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  flex: 1;
  gap: 10px;
  min-height: 0;
  margin-top: 10px;
}
.beyond-grid a {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 64px;
  align-items: center;
  gap: 12px;
  min-height: 0;
  padding: 12px 14px;
  border: 1px solid #eee5da;
  border-radius: 12px;
  color: inherit;
  text-decoration: none;
}
.tile-icon {
  width: 32px;
  height: 32px;
  font-size: 16px;
}
.accent-orange .tile-icon { color: #ff5a1f; }
.accent-purple .tile-icon { color: #6a5bd0; }
.accent-pink .tile-icon { color: #ef3f78; }
.accent-blue .tile-icon { color: #2484db; }
.tile-copy {
  display: grid;
  min-width: 0;
}
.tile-copy strong {
  overflow: hidden;
  font-family: var(--font-display);
  font-size: 18px;
  line-height: 1.1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tile-copy small,
.tile-copy em {
  overflow: hidden;
  color: #6b6762;
  font-size: 11px;
  font-style: normal;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tile-copy b {
  margin-top: 5px;
  font-size: 22px;
  line-height: 1;
}
.spark {
  display: flex;
  justify-content: flex-end;
  align-items: flex-end;
  gap: 4px;
  height: 30px;
}
.spark i {
  width: 7px;
  border-radius: 999px;
  background: #d4745b;
}
.spark i:nth-child(1) { height: 24%; opacity: .62; }
.spark i:nth-child(2) { height: 40%; opacity: .72; }
.spark i:nth-child(3) { height: 64%; opacity: .82; }
.spark i:nth-child(4) { height: 78%; opacity: .92; }
.spark i:nth-child(5) { height: 92%; }
.footprint-card {
  grid-column: 1 / 57;
  grid-row: 3 / 5;
  padding: 16px 24px 14px;
}
.footprint-body {
  display: grid;
  grid-template-columns: minmax(0, 64%) minmax(260px, 36%);
  gap: 20px;
  height: calc(100% - 30px);
  margin-top: 8px;
}
.map-side {
  position: relative;
  min-width: 0;
  min-height: 0;
  padding: 50px 4px 20px;
}
.map-kpis {
  display: grid;
  position: absolute;
  z-index: 2;
  top: 0;
  left: 0;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  width: min(440px, 74%);
}
.map-kpis div {
  padding: 9px 14px;
  border: 1px solid #eee5da;
  border-radius: 10px;
  background: rgba(252, 250, 246, 0.94);
}
.map-kpis span {
  display: block;
  color: #6b6762;
  font-size: 11px;
  line-height: 1;
}
.map-kpis strong {
  display: block;
  margin-top: 5px;
  font-size: 17px;
  line-height: 1;
}
.overview-map {
  width: 100%;
  height: 100%;
  padding: 0 !important;
  margin: 0 !important;
  border: 0 !important;
  box-shadow: none !important;
}
.overview-map :deep(.map-header),
.overview-map :deep(.map-summary),
.overview-map :deep(.country-panel) { display: none; }
.overview-map :deep(.map-layout),
.overview-map :deep(.map-stage),
.overview-map :deep(.map-canvas) {
  width: 100%;
  height: 100%;
  min-height: 196px;
}
.overview-map :deep(.map-layout) {
  grid-template-columns: minmax(0, 1fr);
  gap: 0;
}
.overview-map :deep(.map-stage) {
  border: 0;
  background: transparent;
}
.overview-map :deep(.map-stage::before) { display: none; }
.overview-map :deep(.map-reset-btn) {
  width: 28px;
  height: 28px;
  right: 2px;
  bottom: 2px;
}
.map-legend {
  display: flex;
  position: absolute;
  left: 0;
  bottom: 2px;
  z-index: 3;
  align-items: center;
  gap: 8px;
  color: #6b6762;
  font-size: 11px;
}
.map-legend i {
  display: block;
  width: 72px;
  height: 8px;
  border-radius: 999px;
  background: linear-gradient(90deg, #ead7bd, #dfb17a, #cf855f, #a9583e);
}
.country-table {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  padding: 0 0 0 20px;
  border-left: 1px solid #eee5da;
}
.country-title {
  display: flex;
  align-items: baseline;
  margin-bottom: 8px;
}
.country-title strong {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
}
.country-head,
.country-scroll > a {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) 62px;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid #eee5da;
  color: inherit;
  text-decoration: none;
}
.country-head {
  min-height: 24px;
  color: #6b6762;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}
.country-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
  scrollbar-width: thin;
  scrollbar-color: #d9cbbb transparent;
}
.country-scroll > a {
  min-height: 24px;
  font-size: 12px;
  line-height: 1;
}
.country-scroll > a strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.country-scroll > a b {
  text-align: right;
  font-weight: 750;
}
.view-all {
  margin-top: auto;
  padding-top: 6px;
  color: #ff5a1f;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}
.matrix-card {
  display: flex;
  flex-direction: column;
  grid-column: 57 / 101;
  grid-row: 4;
  padding: 18px 22px 16px;
}
.matrix-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
}
.matrix-title {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.matrix-title .line-icon {
  color: #cf7a3d;
}
.matrix-heading strong {
  font-family: var(--font-display);
  font-size: 17px;
}
.matrix-heading small {
  color: #6b6762;
  font-size: 11px;
}
.level-matrix {
  display: grid;
  flex: 1;
  gap: 3px;
  min-height: 0;
}
.level-matrix > strong {
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 800;
}
.level-matrix > .matrix-row-label {
  justify-content: start;
  padding-left: 8px;
  font-size: 16px;
}
.matrix-corner {
  border: 1px solid #eee5da;
  border-radius: 8px;
  background: rgba(252, 250, 246, .68);
}
.level-matrix > span:not(.matrix-corner) {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(232, 224, 213, 0.9);
  border-radius: 6px;
}
.level-matrix > span b {
  font-size: 21px;
  font-weight: 800;
  line-height: 1;
}
.level-matrix > span small {
  margin-top: 7px;
  color: #171717;
  font-size: 11px;
  line-height: 1;
}
.trend-card {
  grid-row: 5;
  min-height: 0;
  padding: 12px 16px 12px;
}
.trend-card--1 { grid-column: 1 / 26; }
.trend-card--2 { grid-column: 26 / 51; }
.trend-card--3 { grid-column: 51 / 76; }
.trend-card--4 { grid-column: 76 / 101; }
.trend-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}
.trend-heading > div {
  display: flex;
  align-items: center;
  gap: 9px;
}
.trend-heading .line-icon {
  width: 22px;
  height: 22px;
  flex-basis: 22px;
  font-size: 13px;
  color: var(--series-color);
}
.trend-heading strong,
.trend-heading b {
  font-size: 15px;
  line-height: 1;
}
.overview-trend {
  height: calc(100% - 24px);
}
.overview-trend :deep(.trend-card) {
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  box-shadow: none;
  background: transparent;
}
.overview-trend :deep(.chart-top) { display: none; }
.overview-trend :deep(.chart-canvas) {
  height: 100% !important;
  min-height: 96px !important;
}
@media (min-width: 1500px) {
  .overview-layout {
    grid-template-rows:
      minmax(126px, 0.72fr)
      minmax(184px, 0.8fr)
      minmax(36px, 0.22fr)
      minmax(312px, 1.7fr)
      minmax(150px, 1fr);
  }
}
@media (max-width: 1180px) {
  .overview-board { padding-inline: 20px; }
  .overview-layout {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: auto;
  }
  .headline-metrics,
  .overview-title,
  .primary-card,
  .beyond-card,
  .footprint-card,
  .matrix-card,
  .trend-card {
    grid-column: auto !important;
    grid-row: auto !important;
    min-height: 180px;
  }
  .overview-title { min-height: 126px; }
  .footprint-card,
  .matrix-card { grid-column: 1 / -1 !important; }
}
@media (max-width: 760px) {
  .overview-board { padding-inline: 14px; }
  .overview-layout { grid-template-columns: 1fr; }
  .headline-metrics,
  .overview-title,
  .primary-card,
  .beyond-card,
  .footprint-card,
  .matrix-card,
  .trend-card {
    grid-column: 1 / -1 !important;
  }
  .headline-grid,
  .primary-metrics,
  .beyond-grid,
  .footprint-body {
    grid-template-columns: 1fr;
  }
  .country-table {
    padding: 14px 0 0;
    border-top: 1px solid #eee5da;
    border-left: 0;
  }
}
</style>
