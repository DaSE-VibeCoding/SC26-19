<template>
  <div>
    <PageHeader title="论文" subtitle="探索研究论文和学术贡献">
      <template #filters>
        <FilterSelect v-model="filters.range" :options="rangeOptions" @change="onRangeChange" />
        <FilterSelect v-model="filters.order_by" :options="paperSortOptions" @change="onSortChange" />
      </template>
    </PageHeader>

    <AsyncState :loading="summaryState.loading.value" :error="summaryState.error.value" @retry="loadSummary">
      <div class="grid grid-2 gap-20" style="margin-bottom:32px">
        <KpiCard label="论文总数" :value="summaryState.data.value?.total" :delta="summaryState.data.value?.total_delta" />
        <KpiCard label="UpVotes 总数" :value="summaryState.data.value?.upvotes" :delta="summaryState.data.value?.upvotes_delta" />
      </div>
    </AsyncState>

    <AsyncState :loading="trendState.loading.value" :error="trendState.error.value" :height="360" @retry="loadTrend">
      <ActivityChart
        title="论文增长趋势"
        :tabs="[]"
        :data="trendData"
        xKey="t"
        :yKeys="['count_ma', 'count']"
        :seriesNames="['30-day MA', 'Daily']"
        :seriesColors="['#D97757', '#E8B49F']"
        :lineWidths="[2.5, 1]"
        :annotations="trendAnnotations"
        style="margin-bottom:28px"
      />
    </AsyncState>

    <AsyncState :loading="rankState.loading.value" :error="rankState.error.value" :height="400" @retry="loadRank">
      <LeaderboardTable
        :title="rankTitle"
        :columns="columns"
        :rows="paperRankRows"
        subtitleKey="author_names"
        :count="countText"
        :page="rankPage"
        :total-pages="rankState.data.value?.total_pages || 1"
        clickable
        @row-click="onRowClick"
        @page-change="onPageChange"
      />
    </AsyncState>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import KpiCard from '../components/KpiCard.vue'
import ActivityChart from '../components/ActivityChart.vue'
import LeaderboardTable from '../components/LeaderboardTable.vue'
import AsyncState from '../components/AsyncState.vue'
import FilterSelect from '../components/FilterSelect.vue'
import { getPapersSummary, getPapersRank, getPapersIncrementalRank, getPapersTrend } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'
import { useGrowthTrend } from '../composables/useGrowthTrend'

const router = useRouter()
const filters = reactive({ range: '30d', order_by: 'upvotes' })
const rankPage = ref(1)

const isCumulative = computed(() => filters.range === 'all')

const rangeOptions = [
  { value: '7d', label: '过去 7 天' },
  { value: '30d', label: '过去 30 天' },
  { value: '90d', label: '过去 90 天' },
  { value: 'all', label: '全部' },
]

const paperSortOptions = computed(() => {
  return [
    { value: 'upvotes', label: '按 UpVotes' },
  ]
})

const summaryState = useAsyncData(getPapersSummary, { default: {} })
const trendState = useAsyncData((params) => getPapersTrend(params), { default: [] })
const rankState = useAsyncData(() => {}, { default: { rows: [], total: 0, page: 1, total_pages: 1 } })

const { dataWithAverage: trendData, annotations: trendAnnotations } = useGrowthTrend(
  computed(() => trendState.data.value || []),
  { xKey: 't' },
)

const rankTitle = computed(() => {
  if (isCumulative.value) return '论文全量排行'
  const rangeLabel = { '7d': '7天', '30d': '30天', '90d': '90天' }[filters.range] || filters.range
  return `论文发表排行 (${rangeLabel})`
})

const countText = computed(() => {
  const data = rankState.data.value
  if (!data?.total) return null
  const start = (data.page - 1) * 20 + 1
  const end = Math.min(data.page * 20, data.total)
  return `第 ${start}-${end} 名 / 共 ${formatNumber(data.total)} 篇论文`
})

const paperRankRows = computed(() => (rankState.data.value?.rows || []).map((row) => ({
  ...row,
  author_names: formatAuthors(row.authors),
})))

const columns = computed(() => {
  const base = [
    { key: 'rank', label: '#', width: '48px' },
    { key: 'name', label: '论文' },
  ]

  if (isCumulative.value) {
    base.push(
      { key: 'upvotes', label: 'UpVotes', align: 'right', mono: true, format: formatNumber },
      { key: 'trend', label: '趋势', align: 'right' },
    )
  } else {
    base.push(
      { key: 'upvotes', label: 'UpVotes', align: 'right', mono: true, format: formatNumber },
      { key: 'published_at', label: '发表时间', align: 'right', format: formatDate },
    )
  }

  return base
})

function loadSummary() { summaryState.execute() }
function loadTrend() { trendState.execute({ range: filters.range }) }
async function loadRank() {
  const params = { range: filters.range, page: rankPage.value, page_size: 20 }
  rankState.loading.value = true
  rankState.error.value = null
  try {
    if (isCumulative.value) {
      params.order_by = filters.order_by
      rankState.data.value = await getPapersRank(params)
    } else {
      params.sort_by = filters.order_by
      rankState.data.value = await getPapersIncrementalRank(params)
    }
  } catch (e) {
    rankState.error.value = e
  } finally {
    rankState.loading.value = false
  }
}

function onRangeChange() {
  filters.order_by = 'upvotes'
  rankPage.value = 1
  loadTrend()
  loadRank()
}
function onSortChange() { rankPage.value = 1; loadRank() }
function onPageChange(p) { rankPage.value = p; loadRank() }

function formatDate(value) {
  if (!value) return '-'
  return String(value).slice(0, 10)
}

function formatAuthors(value) {
  if (!value) return ''
  const raw = Array.isArray(value) ? value.join(' ') : String(value)
  const embeddedNames = [...raw.matchAll(/["']name["']\s*:\s*["']([^"']+)["']/gi)]
    .map(match => match[1].trim())
  if (embeddedNames.length) return formatAuthorList(embeddedNames)

  let authors = value
  if (typeof value === 'string') {
    try { authors = JSON.parse(value) } catch { authors = value.split(',') }
  }
  if (!Array.isArray(authors)) authors = [authors]
  const names = authors.flatMap((author) => {
    if (author && typeof author === 'object') return author.name || []
    const text = String(author || '').trim()
    if (!text) return []
    try {
      const parsed = JSON.parse(text)
      return parsed?.name || []
    } catch {
      return text
        .replace(/\\+/g, '')
        .replace(/^[\s"'[{(,]+|[\s"'\]}),]+$/g, '')
        .trim()
    }
  }).filter(Boolean)
  return formatAuthorList(names)
}

function formatAuthorList(names) {
  const uniqueNames = [...new Set(names.filter(Boolean))]
  const visibleNames = uniqueNames.slice(0, 5).join(', ')
  return uniqueNames.length >= 5 ? `${visibleNames}, etc.` : visibleNames
}

function onRowClick(row) {
  if (row.id) router.push(`/repo/papers/_/${row.id}`)
}

onMounted(() => { loadSummary(); loadTrend(); loadRank() })
</script>
