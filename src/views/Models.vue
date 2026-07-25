<template>
  <div>
    <PageHeader title="Models" :subtitle="headerSubtitle">
      <template #filters>
        <FilterSelect v-model="filters.granularity" :options="granularityOptions" @change="onGranularityChange" />
      </template>
    </PageHeader>

    <AsyncState :loading="summaryState.loading.value" :error="summaryState.error.value" @retry="loadSummary">
      <div class="grid grid-3 gap-20" style="margin-bottom:32px">
        <StatCard label="Total Models" info="Total number of models tracked in the Hugging Face ecosystem, based on the latest data snapshot." :value="summaryState.data.value?.total" :delta="summaryState.data.value?.total_delta" />
        <StatCard label="Total Downloads" info="Cumulative downloads across all models, based on the latest data snapshot." :value="summaryState.data.value?.downloads" :delta="summaryState.data.value?.downloads_delta" />
        <StatCard :label="newKpiLabel" info="Number of new models created during the current day, week, or month." :value="summaryState.data.value?.new_in_range" :delta="summaryState.data.value?.new_delta" />
      </div>
    </AsyncState>

    <AsyncState :loading="trendState.loading.value" :error="trendState.error.value" :height="360" @retry="loadTrend">
      <ActivityChart
        title="Model growth over time"
        :subtitle="trendSubtitle"
        :tabs="[]"
        :data="filteredTrend"
        xKey="date"
        :yKeys="['count_ma', 'count']"
        :seriesNames="['30-day MA', 'Daily']"
        :seriesColors="['#D97757', '#E8B49F']"
        :lineWidths="[2.5, 1]"
        :annotations="trendPeakAnnotations"
        style="margin-bottom:28px"
      >
        <template #filters>
          <div class="trend-date-range">
            <input
              class="date-input"
              type="date"
              v-model="trendDateFrom"
              :max="trendDateTo || undefined"
            />
            <span class="date-sep">to</span>
            <input
              class="date-input"
              type="date"
              v-model="trendDateTo"
              :min="trendDateFrom || undefined"
            />
            <button
              v-if="trendDateFrom || trendDateTo"
              class="date-clear"
              @click="trendDateFrom = ''; trendDateTo = ''"
            >Clear</button>
          </div>
        </template>
      </ActivityChart>
    </AsyncState>

    <div class="card dist-card">
      <div class="dist-header">
        <div>
          <h3 class="chart-title">Models by task</h3>
        </div>
      </div>

      <AsyncState :loading="distLoading" :error="distError" :height="280" @retry="loadDistribution">
        <div v-if="distRows.length" class="task-table-wrap">
          <table class="task-table">
            <thead>
              <tr>
                <th class="rank-col">Rank</th>
                <th>Task</th>
                <th class="num-col">Models</th>
                <th class="share-col">Share</th>
                <th>Distribution</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in pagedDistRows" :key="row.name">
                <td class="rank-cell">{{ row.rank }}</td>
                <td class="task-name">{{ row.name }}</td>
                <td class="num-cell">{{ formatNumber(row.value) }}</td>
                <td class="share-cell">{{ row.shareText }}</td>
                <td>
                  <div class="dist-bar-track">
                    <span class="dist-bar-fill" :style="{ width: row.barWidth + '%' }"></span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="dist-empty">No distribution data</div>
      </AsyncState>

      <div v-if="distRows.length" class="task-footer">
        <span>Showing all {{ distRows.length }} task categories</span>
        <div class="task-pages">
          <button :disabled="taskPage === 1" @click="taskPage--">&lt;</button>
          <button
            v-for="page in taskPageButtons"
            :key="page.key"
            :class="{ active: page.value === taskPage, dots: page.dots }"
            :disabled="page.dots"
            @click="!page.dots && (taskPage = page.value)"
          >{{ page.label }}</button>
          <button :disabled="taskPage === taskTotalPages" @click="taskPage++">&gt;</button>
        </div>
      </div>
    </div>

    <AsyncState :loading="rankState.loading.value" :error="rankState.error.value" :height="400" @retry="loadRank">
      <LeaderboardTable
        title="Model Incremental Ranking"
        info="Real-time ranking of models by recent download and like growth. Shows which models are gaining the most traction in the current day, week, or month."
        :columns="columns"
        :rows="rankState.data.value?.rows || []"
        :count="countText"
        subtitle-key="author"
        :page="rankPage"
        :total-pages="rankState.data.value?.total_pages || 1"
        clickable
        @row-click="onRowClick"
        @page-change="onPageChange"
      >
        <template #header-actions>
          <FilterSelect v-model="filters.sort_by" :options="modelSortOptions" @change="onSortChange" />
        </template>
      </LeaderboardTable>
    </AsyncState>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import StatCard from '../components/StatCard.vue'
import ActivityChart from '../components/ActivityChart.vue'
import LeaderboardTable from '../components/LeaderboardTable.vue'
import AsyncState from '../components/AsyncState.vue'
import FilterSelect from '../components/FilterSelect.vue'
import { getModelsSummary, getModelsIncrementalRank, getModelsTrend, getModelsDistribution } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'
import { useLocale } from '../composables/useLocale'

const router = useRouter()
const { t } = useLocale()
const filters = reactive({ granularity: 'weekly', sort_by: 'downloads_delta' })
const trendDateFrom = ref('')
const trendDateTo = ref('')
const rankPage = ref(1)
const taskPage = ref(1)
const taskPageSize = 10

const granularityOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

const modelSortOptions = [
  { value: 'downloads', label: 'By Downloads' },
  { value: 'downloads_delta', label: 'By New Downloads' },
  { value: 'likes', label: 'By Likes' },
  { value: 'likes_delta', label: 'By New Likes' },
  { value: 'prs', label: 'By PRs' },
  { value: 'discussions', label: 'By Discussions' },
  { value: 'issues', label: 'By Issues' },
]

const summaryState = useAsyncData((params) => getModelsSummary(params), { default: {} })
const trendState = useAsyncData((params) => getModelsTrend(params), { default: [] })
const rankState = useAsyncData((params) => getModelsIncrementalRank(params), { default: { rows: [], total: 0, page: 1, total_pages: 1 } })
const distData = ref([])
const distLoading = ref(false)
const distError = ref(null)

// Moving average with window adapted to granularity
const trendWithMA = computed(() => {
  const raw = trendState.data.value || []
  if (!raw.length) return []
  const windowMap = { daily: 30, weekly: 4, monthly: 12 }
  const W = windowMap[filters.granularity] || 30
  return raw.map((d, i) => {
    const start = Math.max(0, i - W + 1)
    let sum = 0
    for (let j = start; j <= i; j++) sum += raw[j].count || 0
    return { ...d, count_ma: Math.round(sum / (i - start + 1)) }
  })
})

// Filter trend data by selected date range
const filteredTrend = computed(() => {
  const data = trendWithMA.value
  if (!data.length) return data
  const from = trendDateFrom.value
  const to = trendDateTo.value
  if (!from && !to) return data
  return data.filter(d => {
    if (from && d.date < from) return false
    if (to && d.date > to) return false
    return true
  })
})

const trendPeakAnnotations = computed(() => {
  const data = filteredTrend.value
  if (!data.length) return []

  const peakDaily = data.reduce((peak, item) => ((item.count || 0) > (peak.count || 0) ? item : peak), data[0])
  const peakAverage = data.reduce((peak, item) => ((item.count_ma || 0) > (peak.count_ma || 0) ? item : peak), data[0])
  const peaksSameDate = peakAverage?.date && peakAverage.date === peakDaily?.date
  const points = []

  if (peakDaily?.date && peakDaily.count != null) {
    points.push({
      seriesIndex: 1,
      x: peakDaily.date,
      y: peakDaily.count,
      color: '#E85D35',
      label: `${formatMonthYear(peakDaily.date)}\nDaily peak`,
      position: 'top',
      distance: 10,
      symbolSize: 8,
      symbolOffset: peaksSameDate ? [6, 0] : [0, 0],
      z: 30,
    })
  }

  if (peakAverage?.date && peakAverage.count_ma != null) {
    points.push({
      seriesIndex: 0,
      x: peakAverage.date,
      y: peakAverage.count_ma,
      color: '#D97757',
      label: `${formatMonthYear(peakAverage.date)}\n30-day avg`,
      position: peaksSameDate ? 'bottom' : 'left',
      distance: 10,
      symbolOffset: peaksSameDate ? [-6, 0] : [0, 0],
      z: 28,
    })
  }

  return points
})

const distTotal = computed(() => distData.value.reduce((sum, d) => sum + (Number(d.value) || 0), 0))
const distMax = computed(() => Math.max(...distData.value.map(d => Number(d.value) || 0), 1))

const distRows = computed(() => distData.value.map((d, i) => {
  const value = Number(d.value) || 0
  const share = distTotal.value ? value / distTotal.value : 0
  return {
    rank: i + 1,
    name: d.name || 'Unknown',
    value,
    share,
    shareText: `${(share * 100).toFixed(1)}%`,
    barWidth: Math.max(0.5, (value / distMax.value) * 100),
  }
}))

const taskTotalPages = computed(() => Math.max(1, Math.ceil(distRows.value.length / taskPageSize)))
const pagedDistRows = computed(() => {
  const page = Math.min(taskPage.value, taskTotalPages.value)
  const start = (page - 1) * taskPageSize
  return distRows.value.slice(start, start + taskPageSize)
})

const taskPageButtons = computed(() => {
  const total = taskTotalPages.value
  if (total <= 4) {
    return Array.from({ length: total }, (_, i) => ({ key: `p-${i + 1}`, value: i + 1, label: String(i + 1) }))
  }
  return [
    { key: 'p-1', value: 1, label: '1' },
    { key: 'p-2', value: 2, label: '2' },
    { key: 'p-3', value: 3, label: '3' },
    { key: 'dots', dots: true, label: '...' },
    { key: `p-${total}`, value: total, label: String(total) },
  ]
})

const headerSubtitle = computed(() => {
  const d = summaryState.data.value?.last_updated
  if (d) return t(`Data as of ${d}`, `数据截至 ${d}`)
  return t('Track model performance in the Hugging Face ecosystem', '追踪 Hugging Face 生态中的模型表现')
})

const newKpiLabel = computed(() => {
  const labels = { daily: 'New Today', weekly: 'New This Week', monthly: 'New This Month' }
  return labels[filters.granularity] || 'New'
})

const countText = computed(() => {
  const data = rankState.data.value
  if (!data?.total) return null
  const start = (data.page - 1) * 20 + 1
  const end = Math.min(data.page * 20, data.total)
  return `Rank ${start}-${end} / Total ${formatNumber(data.total)} models`
})

const columns = [
  { key: 'rank', label: '#', width: '48px' },
  { key: 'name', label: 'Model', width: '260px' },
  { key: 'discussions', label: 'Discussions', width: '108px', align: 'right', mono: true, format: value => formatNumber(value || 0) },
  { key: 'prs', label: 'PRs', width: '72px', align: 'right', mono: true, format: value => formatNumber(value || 0) },
  { key: 'issues', label: 'Issues', width: '78px', align: 'right', mono: true, format: value => formatNumber(value || 0) },
  { key: 'downloads', label: 'Downloads', width: '96px', align: 'right', mono: true, format: formatNumber },
  { key: 'downloads_delta', label: 'New D/L', width: '96px', align: 'right', mono: true, format: formatNumber },
  { key: 'downloads_delta_ratio', label: 'D/L Ratio', width: '104px', align: 'right', pill: true },
  { key: 'likes', label: 'Likes', width: '76px', align: 'right', mono: true, format: formatNumber },
  { key: 'likes_delta', label: 'New Likes', width: '90px', align: 'right', mono: true, format: formatNumber },
  { key: 'likes_delta_ratio', label: 'Likes Ratio', width: '108px', align: 'right', pill: true },
]

function loadSummary() { summaryState.execute({ granularity: filters.granularity }) }
function loadTrend() { trendState.execute({ granularity: filters.granularity }) }
function loadRank() {
  rankState.execute({
    granularity: filters.granularity,
    sort_by: filters.sort_by,
    page: rankPage.value,
    page_size: 20,
  })
}

async function loadDistribution() {
  distLoading.value = true
  distError.value = null
  try {
    const result = await getModelsDistribution({ group_by: 'pipeline_tag' })
    distData.value = result || []
  } catch (e) {
    distError.value = e
  } finally {
    distLoading.value = false
  }
}

function onGranularityChange() {
  rankPage.value = 1
  loadSummary()
  loadTrend()
  loadRank()
}

function onSortChange() { rankPage.value = 1; loadRank() }
function onPageChange(p) { rankPage.value = p; loadRank() }

function formatMonthYear(dateStr) {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString('en', { month: 'short', year: 'numeric' })
}

function buildModelRoute(row) {
  const rawId = row?.model_id || row?.id || row?.name
  const author = row?.author
  if (typeof rawId === 'string' && rawId.includes('/')) {
    if (author && rawId.startsWith(`${author}/`)) {
      return `/repo/models/${author}/${rawId.slice(author.length + 1)}`
    }
    const parts = rawId.split('/')
    return `/repo/models/${parts[0]}/${parts.slice(1).join('/')}`
  }
  if (author && row?.name) return `/repo/models/${author}/${row.name}`
  return ''
}

function onRowClick(row) {
  const route = buildModelRoute(row)
  if (route) router.push(route)
}

watch(taskTotalPages, (total) => {
  if (taskPage.value > total) taskPage.value = total
})

onMounted(() => { loadSummary(); loadTrend(); loadRank(); loadDistribution() })
</script>

<style scoped>
/* Trend date range */
.trend-date-range {
  display: flex;
  align-items: center;
  gap: 10px;
}
.date-input {
  height: 38px;
  min-width: 144px;
  padding: 0 12px;
  border: 1px solid #E6DFD8;
  border-radius: 8px;
  background: rgba(255, 253, 248, 0.95);
  color: #141413;
  font-size: 13px;
  font-weight: 700;
  font-family: inherit;
  outline: none;
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.date-input:focus {
  border-color: #cc785c;
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.14);
}
.date-sep {
  font-size: 13px;
  color: #6c6a64;
  font-weight: 500;
}
.date-clear {
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #8A8178;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.15s ease;
}
.date-clear:hover {
  color: #cc785c;
}

/* Distribution card */
.dist-card {
  padding: 26px 28px 24px;
  margin-bottom: 28px;
  background: rgba(255, 253, 248, 0.94);
  border: 1px solid #E6DFD8;
  border-radius: 12px;
  box-shadow: 0 16px 48px rgba(20, 20, 19, 0.06);
}
.dist-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}
.chart-title {
  font-size: 26px;
  font-weight: 800;
  color: #141413;
  margin: 0;
  line-height: 1.18;
  letter-spacing: 0;
}
.chart-sub {
  font-size: 14px;
  color: #8A8178;
  margin: 6px 0 0;
  line-height: 1.4;
}
.task-table-wrap {
  overflow-x: hidden;
  border: 1px solid #E6DFD8;
  border-radius: 8px;
}
.task-table {
  width: 100%;
  max-width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}
.task-table th,
.task-table td {
  height: 34px;
  padding: 0 18px;
  border-bottom: 1px solid #EBE6DF;
  text-align: left;
}
.task-table th {
  color: #141413;
  font-size: 13px;
  font-weight: 800;
}
.task-table td {
  color: #3d3d3a;
  font-size: 14px;
  font-weight: 500;
}
.task-table tbody tr:last-child td { border-bottom: none; }
.task-table tbody tr:hover { background: rgba(204, 120, 92, 0.05); }
.rank-col { width: 88px; text-align: center !important; }
.num-col { width: 18%; }
.share-col { width: 14%; }
.rank-cell {
  color: #e65c31 !important;
  text-align: center !important;
  font-variant-numeric: tabular-nums;
}
.task-name {
  color: #141413 !important;
  font-weight: 800 !important;
}
.num-cell,
.share-cell {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dist-bar-track {
  height: 6px;
  width: 100%;
  overflow: hidden;
  border-radius: 999px;
  background: #f3eee9;
}
.dist-bar-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #e65c31, #cc785c);
}
.dist-empty {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8A8178;
  font-size: 14px;
}
.task-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 16px;
  color: #8A8178;
  font-size: 14px;
  font-weight: 500;
}
.task-pages {
  display: flex;
  align-items: center;
  gap: 8px;
}
.task-pages button {
  width: 34px;
  height: 34px;
  border: 1px solid #E6DFD8;
  border-radius: 8px;
  background: rgba(255, 253, 248, 0.95);
  color: #141413;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.task-pages button.active {
  background: #f8dfd6;
  border-color: #f8dfd6;
  color: #e65c31;
}
.task-pages button:disabled {
  cursor: default;
  opacity: 0.45;
}
.task-pages button.dots {
  border-color: transparent;
  background: transparent;
  color: #6c6a64;
  opacity: 1;
}

@media (max-width: 760px) {
  .trend-date-range,
  .dist-header,
  .task-footer {
    align-items: stretch;
    flex-direction: column;
  }
  .date-input {
    width: 100%;
  }
}

</style>
