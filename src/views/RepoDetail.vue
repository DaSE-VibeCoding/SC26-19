<template>
  <div>
    <!-- Breadcrumb -->
    <div class="breadcrumb">
      <router-link :to="'/' + route.params.type">{{ typeName }}</router-link>
      <span class="breadcrumb-sep">/</span>
      <span v-if="!isPaper">{{ route.params.owner }}</span>
      <span v-if="!isPaper" class="breadcrumb-sep">/</span>
      <span style="color:var(--text)">{{ route.params.name }}</span>
    </div>

    <!-- Repo Header -->
    <AsyncState :loading="detailState.loading.value" :error="detailState.error.value" @retry="loadDetail">
      <template v-if="isPaper">
        <article class="paper-detail">
          <section class="paper-hero card">
            <div class="paper-kicker">
              <span class="badge badge-orange">Papers</span>
              <span class="paper-id">{{ paperId }}</span>
            </div>
            <h1 class="paper-title">{{ paperTitle }}</h1>

            <div v-if="paperAuthors.length" class="paper-authors">
              <span class="paper-authors-label">Authors</span>
              <div class="author-list">
                <span v-for="author in paperAuthors" :key="author" class="author-chip">{{ author }}</span>
              </div>
            </div>

            <div class="paper-meta-grid">
              <div class="paper-meta-item">
                <span>发表日期</span>
                <strong>{{ formatDate(detail.published_at) }}</strong>
              </div>
              <div class="paper-meta-item">
                <span>UpVotes</span>
                <strong>{{ formatNumber(detail.upvotes) }}</strong>
              </div>
              <div class="paper-meta-item">
                <span>数据日期</span>
                <strong>{{ formatDate(detail.snapshot_date) }}</strong>
              </div>
            </div>

            <div class="paper-actions">
              <a :href="hfUrl" target="_blank" rel="noopener" class="paper-link primary">Hugging Face</a>
              <a :href="arxivAbsUrl" target="_blank" rel="noopener" class="paper-link">arXiv</a>
              <a :href="arxivPdfUrl" target="_blank" rel="noopener" class="paper-link">PDF 下载</a>
            </div>
          </section>

          <section class="paper-content-grid">
            <div class="card paper-summary-card">
              <div class="section-header compact">
                <span class="section-title" style="margin-bottom:0">Summary</span>
              </div>
              <p v-if="detail.summary" class="paper-summary">{{ detail.summary }}</p>
              <p v-else class="paper-empty">暂无摘要信息。</p>
            </div>
          </section>
        </article>
      </template>

      <template v-else>
      <div class="repo-header" style="margin-bottom:32px">
        <div class="repo-title-row">
          <h1 class="page-title">{{ route.params.name }}</h1>
          <span class="badge badge-blue">{{ typeName }}</span>
          <span v-if="detailState.data.value?.license" class="badge badge-purple">{{ detailState.data.value.license }}</span>
          <a :href="hfUrl" target="_blank" rel="noopener" class="hf-link">View on HuggingFace ↗</a>
        </div>
        <p v-if="detailState.data.value?.description" class="page-subtitle">{{ detailState.data.value.description }}</p>
      </div>

      <!-- KPIs -->
      <div class="grid grid-4 gap-20" style="margin-bottom:32px">
        <KpiCard emoji="📥" label="Downloads (30d)" :value="detailState.data.value?.downloads" />
        <KpiCard emoji="📥" label="Downloads (All Time)" :value="detailState.data.value?.downloads_all_time" />
        <KpiCard emoji="❤️" label="Likes" :value="detailState.data.value?.likes" />
        <KpiCard emoji="🔥" label="Trending Score" :value="detailState.data.value?.trending_score" />
      </div>

      <!-- Discussions & PRs -->
      <div class="grid grid-3 gap-20" style="margin-bottom:32px">
        <KpiCard emoji="💬" label="Total Discussions" :value="detailState.data.value?.total_discussions" />
        <KpiCard emoji="🔀" label="Pull Requests" :value="detailState.data.value?.total_prs" />
        <KpiCard emoji="🐛" label="Issues" :value="detailState.data.value?.total_issues" />
      </div>

      <!-- ModelRank KPIs -->
      <div v-if="isModel" class="grid grid-3 gap-20" style="margin-bottom:32px">
        <KpiCard emoji="📊" label="ModelRank Score" info="Graph-normalized composite score from the latest monthly ModelRank snapshot." :value="detailState.data.value?.score_normalized" />
        <KpiCard emoji="🏆" label="Monthly Rank" info="Rank position in the latest monthly ModelRank leaderboard." :value="detailState.data.value?.monthly_rank" />
        <KpiCard emoji="🌿" label="Derivatives" info="Number of derivative models fine-tuned or adapted from this model." :value="detailState.data.value?.n_derivatives" />
      </div>
      </template>
    </AsyncState>

    <template v-if="!isPaper">
    <!-- Related Repos -->
    <section v-if="isModel" class="card related-card">
      <div class="section-header related-header">
        <div>
          <h2 class="section-title related-title">Related Repositories</h2>
          <p class="section-desc">Explore model lineage and repositories from the same author.</p>
        </div>
        <span class="related-count">{{ t(`${relatedTotalLabel} repositories`, `共 ${relatedTotalLabel} 个仓库`) }}</span>
      </div>
      <div class="related-content-shell">
      <AsyncState :loading="relatedLoading" :error="relatedError" @retry="loadRelated">
        <template v-if="relatedTotal">
        <div class="relation-overview" role="tablist" aria-label="Repository relationship">
          <button
            v-for="relation in relationOptions"
            :key="relation.key"
            class="relation-summary"
            :class="{ active: activeRelation === relation.key }"
            type="button"
            role="tab"
            :aria-selected="activeRelation === relation.key"
            @click="selectRelation(relation.key)"
          >
            <span class="relation-summary__label">{{ relation.label }}</span>
            <strong>{{ relatedCountLabel(relatedGroups[relation.key].length) }}</strong>
            <small>{{ relation.description }}</small>
          </button>
        </div>
        <div class="related-table-heading">
          <div>
            <strong>{{ activeRelationOption.label }}</strong>
            <span>{{ activeRelationOption.tableDescription }}</span>
          </div>
          <span>{{ t(`${relatedCountLabel(activeRelatedRows.length)} results`, `${relatedCountLabel(activeRelatedRows.length)} 条结果`) }}</span>
        </div>
        <div v-if="activeRelatedRows.length" class="related-table-scroll">
          <table class="related-table">
            <thead>
              <tr>
                <th class="related-rank">{{ t('Rank', '排名') }}</th>
                <th v-for="column in relatedTableColumns" :key="column.key" :class="column.class" @click="toggleRelatedSort(column.key)">
                  {{ column.label }}
                  <span class="sort-icon" :class="{ active: relatedSortKey === column.key }">{{ relatedSortKey === column.key ? (relatedSortDir === 'asc' ? '↑' : '↓') : '⇅' }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(repo, index) in activeRelatedRows" :key="`${repo.owner}/${repo.name}`">
                <td class="related-rank">{{ index + 1 }}</td>
                <td>
                  <router-link :to="repoRoute(repo)" class="related-name">{{ repo.owner }}/{{ repo.name }}</router-link>
                  <span class="related-type">{{ repo.type }}</span>
                </td>
                <td class="related-author">{{ repo.author || repo.owner || '—' }}</td>
                <td class="related-number">{{ formatNumber(repo.downloads_all_time ?? repo.downloads) }}</td>
                <td class="related-number">{{ formatNumber(repo.likes) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="related-empty">No {{ activeRelationOption.label.toLowerCase() }} found.</div>
        </template>
        <div v-else class="related-empty">No related repositories found.</div>
      </AsyncState>
      </div>
    </section>

    <!-- Trend Charts -->
    <section class="metrics-section">
      <div class="metrics-heading">
        <div>
          <h2 class="metrics-title">{{ activityTitle }}</h2>
          <p class="section-desc">{{ activityDescription }}</p>
        </div>
        <div class="trend-date-range">
          <input v-model="trendDateFrom" class="date-input" type="date" :max="trendDateTo || undefined" aria-label="Start date" />
          <span class="date-sep">to</span>
          <input v-model="trendDateTo" class="date-input" type="date" :min="trendDateFrom || undefined" aria-label="End date" />
          <button v-if="trendDateFrom || trendDateTo" class="date-clear" @click="clearTrendDates">Clear</button>
        </div>
      </div>
      <AsyncState :loading="metricsState.loading.value" :error="metricsState.error.value" :height="600" @retry="loadMetrics">
      <div class="metrics-grid">
        <ActivityChart
          title="Downloads Over Time" :tabs="[]"
          :data="filteredMetrics" xKey="t" :yKeys="['downloads_all_time']" :seriesNames="['Downloads']" :height="240"
        />
        <ActivityChart
          title="Likes Over Time" :tabs="[]"
          :data="filteredMetrics" xKey="t" :yKeys="['likes']" :seriesNames="['Likes']" :height="240"
        />
        <ActivityChart
          title="Discussions & PRs Over Time" :tabs="[]"
          :data="filteredMetrics" xKey="t" :yKeys="['total_discussions', 'total_prs', 'total_issues']" :seriesNames="['Discussions', 'Pull Requests', 'Issues']" :height="240"
        />
        <ActivityChart
          title="Trending Score Over Time" :tabs="[]"
          :data="filteredMetrics" xKey="t" :yKeys="['trending_score']" :seriesNames="['Trending Score']" :height="240"
        />
      </div>
      </AsyncState>
    </section>

    <!-- ModelRank Trend -->
    <AsyncState v-if="isModel" :loading="rankTrendState.loading.value" :error="rankTrendState.error.value" :height="300" @retry="loadRankTrend">
      <div v-if="rankTrendState.data.value?.length" style="margin-top:24px">
        <ActivityChart
          title="ModelRank Trend" :tabs="[]"
          :data="rankTrendState.data.value || []" xKey="t"
          :yKeys="['score_normalized', 'rank']" :seriesNames="['Score', 'Rank']"
          :dualAxis="true"
          :inverseRightAxis="true"
        />
      </div>
    </AsyncState>
    </template>
  </div>
</template>

<script setup>
import { onMounted, computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import KpiCard from '../components/KpiCard.vue'
import ActivityChart from '../components/ActivityChart.vue'
import AsyncState from '../components/AsyncState.vue'
import { getRepoDetail, getRepoMetrics, getRelatedRepos, getRepoModelRankTrend } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'
import { useLocale } from '../composables/useLocale'

const route = useRoute()
const { t } = useLocale()

const TYPE_NAMES = { models: 'Models', datasets: 'Datasets', spaces: 'Spaces', papers: 'Papers' }
const typeName = computed(() => TYPE_NAMES[route.params.type] || route.params.type)
const isModel = computed(() => route.params.type === 'models')
const isDataset = computed(() => route.params.type === 'datasets')
const isPaper = computed(() => route.params.type === 'papers')
const paperId = computed(() => route.params.owner === '_' ? route.params.name : `${route.params.owner}/${route.params.name}`)

const HF_PATH_PREFIX = { models: '', datasets: 'datasets/', spaces: 'spaces/', papers: 'papers/' }
const hfUrl = computed(() => {
  const prefix = HF_PATH_PREFIX[route.params.type] ?? ''
  return `https://huggingface.co/${prefix}${paperId.value}`
})
const arxivAbsUrl = computed(() => `https://arxiv.org/abs/${paperId.value}`)
const arxivPdfUrl = computed(() => `https://arxiv.org/pdf/${paperId.value}`)

function badgeColor(type) {
  const map = { models: 'blue', datasets: 'green', spaces: 'purple', papers: 'orange' }
  return map[type] || 'blue'
}

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10)
  return date.toISOString().slice(0, 10)
}

function unique(items) {
  return [...new Set(items.filter(Boolean))]
}

function cleanAuthorName(value) {
  return String(value || '')
    .replace(/\\+/g, '')
    .replace(/^[\s"'[{(,]+|[\s"'\]}),]+$/g, '')
    .replace(/^name:\s*/i, '')
    .trim()
}

function normalizeAuthors(value) {
  if (!value) return []
  const values = Array.isArray(value) ? value : [value]
  const raw = values.join(' ')
  const jsonNames = [...raw.matchAll(/"name"\s*:\s*"([^"]+)"/g)]
    .map((match) => cleanAuthorName(match[1]))
  if (jsonNames.length) return unique(jsonNames)

  if (values.length === 1 && typeof values[0] === 'string') {
    try {
      const parsed = JSON.parse(values[0])
      if (Array.isArray(parsed)) {
        return unique(parsed.map((item) => cleanAuthorName(item?.name || item)))
      }
    } catch {
      // ClickHouse may return partially split JSON-like author strings.
    }
  }

  return unique(values
    .flatMap((item) => String(item).split(','))
    .map(cleanAuthorName)
    .filter((item) => item && !item.includes('_id') && item !== 'true' && item !== 'false' && item !== 'hidden'))
}

const RELATION_LABELS = { upstream: 'Upstream', downstream: 'Downstream', same_author: 'Same Author' }
function relationLabel(relation) {
  return RELATION_LABELS[relation] || relation
}

const detailState = useAsyncData(
  () => getRepoDetail(route.params.type, route.params.owner, route.params.name),
  { default: {} }
)
const detail = computed(() => detailState.data.value || {})
const paperTitle = computed(() => detail.value.title || route.params.name)
const paperAuthors = computed(() => normalizeAuthors(detail.value.authors))
const activityTitle = computed(() => {
  if (isDataset.value) return t('Dataset activity', '数据集活跃度')
  if (route.params.type === 'spaces') return t('Space activity', '空间活跃度')
  return t('Repository activity', '仓库活跃度')
})
const activityDescription = computed(() => {
  if (isDataset.value) return t('Compare dataset signals across the selected period.', '对比该数据集在所选时间范围内的指标变化。')
  if (route.params.type === 'spaces') return t('Compare space signals across the selected period.', '对比该空间在所选时间范围内的指标变化。')
  return t('Compare repository signals across the selected period.', '对比该仓库在所选时间范围内的指标变化。')
})
const relatedGroups = ref({ downstream: [], upstream: [], same_author: [] })
const relatedLoading = ref(false)
const relatedError = ref(null)
const metricsState = useAsyncData(
  (params) => getRepoMetrics(route.params.type, route.params.owner, route.params.name, params),
  { default: [] }
)
const rankTrendState = useAsyncData(
  () => getRepoModelRankTrend(route.params.type, route.params.owner, route.params.name),
  { default: [] }
)

const relationOptions = computed(() => [
  { label: t('Downstream Models', '下游模型'), key: 'downstream', description: t('Derived models', '衍生模型'), tableDescription: t('Models derived or fine-tuned from this repository.', '由此仓库衍生或微调的模型。') },
  { label: t('Upstream Models', '上游模型'), key: 'upstream', description: t('Base models', '基础模型'), tableDescription: t('Base repositories referenced by this model.', '此模型引用的基础仓库。') },
  { label: t('Same-author Models', '同作者模型'), key: 'same_author', description: t('Other work', '其他作品'), tableDescription: t('Other repositories published by the same author.', '同一作者发布的其他仓库。') },
])
const relatedTableColumns = computed(() => [
  { label: t('Model', '模型'), key: 'name' },
  { label: t('Author', '作者'), key: 'author' },
  { label: t('Downloads', '下载量'), key: 'downloads_all_time', class: 'related-number' },
  { label: t('Likes', '点赞数'), key: 'likes', class: 'related-number' },
])
const activeRelation = ref('downstream')
const relatedSortKey = ref('likes')
const relatedSortDir = ref('desc')
const trendDateFrom = ref('')
const trendDateTo = ref('')

const relatedTotal = computed(() => Object.values(relatedGroups.value).reduce((sum, rows) => sum + rows.length, 0))
const relatedTotalLabel = computed(() => String(relatedTotal.value))
const activeRelationOption = computed(() => relationOptions.value.find(item => item.key === activeRelation.value) || relationOptions.value[0])
const activeRelatedRows = computed(() => {
  const rows = [...(relatedGroups.value[activeRelation.value] || [])]
  const key = relatedSortKey.value
  const direction = relatedSortDir.value === 'asc' ? 1 : -1
  return rows.sort((a, b) => {
    const left = key === 'author' ? (a.author || a.owner) : a[key]
    const right = key === 'author' ? (b.author || b.owner) : b[key]
    if (typeof left === 'number' || typeof right === 'number') return ((Number(left) || 0) - (Number(right) || 0)) * direction
    return String(left || '').localeCompare(String(right || '')) * direction
  })
})
const filteredMetrics = computed(() => (metricsState.data.value || []).filter((item) => {
  const date = String(item.t || '').slice(0, 10)
  return (!trendDateFrom.value || date >= trendDateFrom.value) && (!trendDateTo.value || date <= trendDateTo.value)
}))

function loadDetail() { detailState.execute() }
async function loadRelated() {
  if (!isModel.value) return
  relatedLoading.value = true
  relatedError.value = null
  try {
    const [downstream, upstream, sameAuthor] = await Promise.all([
      getRelatedRepos(route.params.type, route.params.owner, route.params.name, { relation: 'downstream', limit: 'all' }),
      getRelatedRepos(route.params.type, route.params.owner, route.params.name, { relation: 'upstream', limit: 'all' }),
      getRelatedRepos(route.params.type, route.params.owner, route.params.name, { relation: 'same_author', limit: 'all' }),
    ])
    relatedGroups.value = { downstream: downstream || [], upstream: upstream || [], same_author: sameAuthor || [] }
  } catch (error) {
    relatedError.value = error
  } finally {
    relatedLoading.value = false
  }
}
function relatedCountLabel(count) { return String(count) }
function loadMetrics() {
  if (isPaper.value) return
  metricsState.execute({ range: 'all' })
}
function loadRankTrend() {
  if (!isModel.value) return
  rankTrendState.execute()
}
function toggleRelatedSort(key) {
  if (relatedSortKey.value === key) relatedSortDir.value = relatedSortDir.value === 'asc' ? 'desc' : 'asc'
  else { relatedSortKey.value = key; relatedSortDir.value = 'desc' }
}
function selectRelation(key) { activeRelation.value = key; relatedSortKey.value = 'likes'; relatedSortDir.value = 'desc' }
function repoRoute(repo) { return `/repo/${repo.type}/${repo.owner}/${repo.name}` }
function clearTrendDates() { trendDateFrom.value = ''; trendDateTo.value = '' }

function loadPage() {
  loadDetail()
  if (!isPaper.value) {
    if (isModel.value) loadRelated()
    loadMetrics()
    if (isModel.value) loadRankTrend()
  }
}

onMounted(loadPage)
watch(() => route.params, loadPage)
</script>

<style scoped>
.repo-title-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.hf-link {
  margin-left: auto; font-size: 13px; font-weight: 500;
  color: var(--blue); text-decoration: none; white-space: nowrap;
}
.hf-link:hover { text-decoration: underline; }

.section-header {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 16px; gap: 16px;
}
.section-header.compact { margin-bottom: 12px; }

.paper-detail {
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.paper-hero {
  padding: 28px;
  border-color: rgba(226, 112, 71, 0.22);
  background: linear-gradient(180deg, rgba(255, 248, 242, 0.95), rgba(255, 255, 255, 0.98));
}
.paper-kicker {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.paper-id {
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0;
}
.paper-title {
  max-width: 1080px;
  margin: 0 0 16px;
  color: var(--text);
  font-size: 34px;
  line-height: 1.18;
  letter-spacing: 0;
}
.paper-authors {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 22px;
}
.paper-authors-label {
  flex: 0 0 auto;
  padding-top: 7px;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}
.paper-meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 22px;
}
.paper-meta-item {
  padding: 14px 16px;
  border: 1px solid var(--border-light);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.78);
}
.paper-meta-item span,
.side-label,
.paper-facts dt {
  display: block;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0;
}
.paper-meta-item strong {
  display: block;
  margin-top: 8px;
  color: var(--text);
  font-size: 22px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.paper-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.paper-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 38px;
  padding: 0 16px;
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text);
  background: white;
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}
.paper-link:hover {
  border-color: rgba(226, 112, 71, 0.48);
  color: #c6502e;
}
.paper-link.primary {
  border-color: #d9623b;
  color: white;
  background: #d9623b;
}
.paper-link.primary:hover {
  color: white;
  background: #bf4f2d;
}
.paper-content-grid {
  display: block;
}
.paper-summary-card {
  padding: 24px;
}
.paper-summary {
  margin: 0;
  color: var(--text);
  font-size: 16px;
  line-height: 1.8;
}
.paper-empty {
  margin: 0;
  color: var(--text-muted);
  font-size: 14px;
}
.author-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.author-chip {
  max-width: 100%;
  padding: 7px 10px;
  border: 1px solid rgba(226, 112, 71, 0.22);
  border-radius: 8px;
  color: #914226;
  background: rgba(255, 241, 232, 0.72);
  font-size: 13px;
  font-weight: 650;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.paper-facts {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
}
.paper-facts div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-light);
}
.paper-facts div:last-child {
  padding-bottom: 0;
  border-bottom: none;
}
.paper-facts dd {
  margin: 0;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
  text-align: right;
  word-break: break-word;
}
.paper-facts a {
  color: #c6502e;
  text-decoration: none;
}
.paper-facts a:hover { text-decoration: underline; }

.related-card {
  padding: 0;
  margin-bottom: 40px;
  overflow: visible;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.related-header {
  padding: 0 0 18px;
  border-bottom: 0;
}
.related-title,
.metrics-title {
  margin: 0 0 6px;
  color: var(--text);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -0.02em;
}
.related-count { color: var(--text-tertiary); font-size: 12px; font-weight: 600; white-space: nowrap; }
.related-content-shell { padding: 18px 0 22px; overflow: hidden; border: 1px solid var(--border); border-radius: 12px; background: color-mix(in srgb, var(--surface) 38%, transparent); }
.relation-overview { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; margin: 0 24px; overflow: hidden; border: 1px solid var(--border-light); border-radius: 8px; background: var(--surface); }
.relation-summary { position: relative; display: flex; min-width: 0; padding: 18px 24px 17px; overflow: hidden; flex-direction: column; align-items: flex-start; border: 0; border-right: 1px solid var(--border-light); border-radius: 0; background: transparent; color: var(--text); text-align: left; cursor: pointer; transition: background .2s ease, color .2s ease; }
.relation-summary:last-child { border-right: 0; }
.relation-summary::before { content: ''; position: absolute; inset: auto 24px -1px; height: 2px; background: transparent; transition: background .2s ease; }
.relation-summary:hover { background: rgba(20, 20, 19, 0.025); }
.relation-summary.active { background: rgba(204, 120, 92, 0.055); }
.relation-summary.active::before { background: #c86f51; }
.relation-summary__label { color: var(--text-secondary); font-size: 12px; font-weight: 650; letter-spacing: .01em; }
.relation-summary strong { margin-top: 8px; font-family: var(--font-body); font-size: 25px; font-weight: 600; line-height: 1.05; letter-spacing: -.02em; }
.relation-summary small { margin-top: 7px; color: var(--text-tertiary); font-size: 11px; font-weight: 450; }
.related-table-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding: 22px 24px 12px; }
.related-table-heading div { display: flex; flex-direction: column; gap: 4px; }
.related-table-heading strong { color: var(--text); font-size: 14px; font-weight: 650; }
.related-table-heading span { color: var(--text-tertiary); font-size: 11px; line-height: 1.5; }
.related-table-scroll { max-height: 430px; margin: 0 24px; overflow-x: hidden; overflow-y: auto; border: 1px solid var(--border-light); border-radius: 8px; scrollbar-width: thin; }
.related-table { width: 100%; max-width: 100%; table-layout: fixed; border-collapse: collapse; }
.related-table th { position: sticky; top: 0; z-index: 2; padding: 12px 14px; border-bottom: 1px solid var(--border-light); background: color-mix(in srgb, var(--surface) 96%, var(--bg-secondary)); color: var(--text-secondary); font-size: 13px; font-weight: 650; letter-spacing: .015em; text-align: left; cursor: pointer; }
.related-table th:nth-child(2) { width: 38%; }
.related-table th:nth-child(3) { width: 22%; }
.related-table td { height: 54px; padding: 10px 14px; border-bottom: 1px solid var(--border-light); color: var(--text-secondary); font-size: 14px; font-weight: 450; vertical-align: middle; }
.related-table tbody tr { transition: background .16s ease; }
.related-table tbody tr:hover { background: rgba(20, 20, 19, 0.025); }
.sort-icon { margin-left: 5px; color: var(--text-tertiary); font-size: 10px; }
.sort-icon.active { color: #cc785c; }
.related-rank { width: 58px; color: var(--text-tertiary); text-align: center !important; cursor: default !important; font-variant-numeric: tabular-nums; }
.related-name { display: inline-block; max-width: calc(100% - 60px); overflow: hidden; color: #a8543a; font-weight: 600; font-size: 14px; text-overflow: ellipsis; vertical-align: middle; white-space: nowrap; }
.related-name:hover { text-decoration: underline; }
.related-type { display: inline-flex; margin-left: 8px; padding: 2px 6px; border-radius: 4px; background: transparent; color: var(--text-tertiary); font-size: 9px; font-weight: 600; vertical-align: middle; }
.related-author { overflow: hidden; color: var(--text-secondary); font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
.related-number { text-align: right !important; font-variant-numeric: tabular-nums; }
.related-empty { padding: 48px 28px; color: var(--text-tertiary); text-align: center; }

.metrics-section { margin-bottom: 4px; }
.metrics-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 18px; }
.metrics-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.metrics-grid :deep(.trend-card) { min-width: 0; margin-bottom: 0; padding: 22px 24px 24px; box-shadow: none; }
.metrics-grid :deep(.chart-title) { font-size: 19px; }
.trend-date-range { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.date-input { height: 36px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 12px; }
.date-input:focus-visible { outline: 2px solid rgba(204, 120, 92, 0.35); outline-offset: 2px; }
.date-sep { color: var(--text-tertiary); font-size: 12px; }
.date-clear { height: 36px; padding: 0 11px; border: 0; background: transparent; color: #b95d40; font-size: 12px; font-weight: 650; cursor: pointer; }

@media (max-width: 920px) {
  .metrics-grid { grid-template-columns: 1fr; }
  .paper-title { font-size: 28px; }
  .paper-meta-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 560px) {
  .related-header, .metrics-heading { align-items: flex-start; flex-direction: column; }
  .related-header { padding: 0 0 16px; }
  .related-content-shell { padding: 12px; border-radius: 10px; }
  .relation-overview { grid-template-columns: 1fr; margin: 0; border-radius: 6px; }
  .relation-summary { border-right: 0; border-bottom: 1px solid var(--border-light); }
  .relation-summary:last-child { border-bottom: 0; }
  .related-table-heading { padding-inline: 4px; }
  .related-table-scroll { margin-inline: 0; border-radius: 6px; }
  .relation-summary { display: grid; grid-template-columns: 1fr auto; align-items: center; }
  .relation-summary strong { grid-row: 1 / 3; grid-column: 2; margin: 0; }
  .relation-summary small { margin-top: 4px; }
  .metrics-title { font-size: 24px; }
  .paper-hero,
  .paper-summary-card { padding: 18px; }
  .paper-title { font-size: 24px; }
  .paper-authors { flex-direction: column; gap: 8px; }
  .paper-authors-label { padding-top: 0; }
  .paper-meta-grid { grid-template-columns: 1fr; }
  .paper-actions { flex-direction: column; }
  .paper-link { width: 100%; }
}
</style>
