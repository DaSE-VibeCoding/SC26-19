<template>
  <div>
    <PageHeader title="Spaces" :subtitle="headerSubtitle">
      <template #filters>
        <FilterSelect v-model="filters.granularity" :options="granularityOptions" @change="onGranularityChange" />
      </template>
    </PageHeader>

    <AsyncState :loading="summaryState.loading.value" :error="summaryState.error.value" @retry="loadSummary">
      <div class="grid grid-3 gap-20" style="margin-bottom:32px">
        <StatCard label="Total Spaces" info="Total number of spaces tracked in the Hugging Face ecosystem, based on the latest data snapshot." :value="summaryState.data.value?.total" :delta="summaryState.data.value?.total_delta" />
        <StatCard label="Total Likes" info="Cumulative likes across all spaces, based on the latest data snapshot." :value="summaryState.data.value?.likes" :delta="summaryState.data.value?.likes_delta" />
        <StatCard :label="newKpiLabel" info="Number of new spaces created during the current day, week, or month." :value="summaryState.data.value?.new_in_range" :delta="summaryState.data.value?.new_delta" />
      </div>
    </AsyncState>

    <AsyncState :loading="trendState.loading.value" :error="trendState.error.value" :height="360" @retry="loadTrend">
      <ActivityChart
        title="Space Growth Trend"
        :tabs="[]"
        :data="trendData"
        xKey="date"
        :yKeys="['count_ma', 'count']"
        :seriesNames="['30-day MA', 'Daily']"
        :seriesColors="['#D97757', '#E8B49F']"
        :lineWidths="[2.5, 1]"
        :annotations="trendAnnotations"
        :dualAxis="false"
        style="margin-bottom:28px"
      />
    </AsyncState>

    <DistributionTable
      title="Spaces by SDK"
      :data="distData"
      :loading="distLoading"
      :error="distError"
      item-label="SDK"
      value-label="Spaces"
      footer-label="SDK categories"
      @retry="loadDistribution"
    />

    <AsyncState :loading="rankState.loading.value" :error="rankState.error.value" :height="400" @retry="loadRank">
      <LeaderboardTable
        title="Space Incremental Ranking"
        info="Real-time ranking of spaces by recent like growth. Shows which spaces are gaining the most traction in the current day, week, or month."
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
          <FilterSelect v-model="filters.sort_by" :options="spaceSortOptions" @change="onSortChange" />
        </template>
      </LeaderboardTable>
    </AsyncState>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import StatCard from '../components/StatCard.vue'
import ActivityChart from '../components/ActivityChart.vue'
import DistributionTable from '../components/DistributionTable.vue'
import LeaderboardTable from '../components/LeaderboardTable.vue'
import AsyncState from '../components/AsyncState.vue'
import FilterSelect from '../components/FilterSelect.vue'
import { getSpacesSummary, getSpacesIncrementalRank, getSpacesTrend, getSpacesDistribution } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'
import { useGrowthTrend } from '../composables/useGrowthTrend'
import { useLocale } from '../composables/useLocale'
import { buildRepoDetailRoute } from '../utils/repoRoute'

const router = useRouter()
const { t } = useLocale()
const filters = reactive({ granularity: 'weekly', sort_by: 'likes_delta' })
const rankPage = ref(1)

const granularityOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

const spaceSortOptions = [
  { value: 'likes', label: 'By Likes' },
  { value: 'likes_delta', label: 'By New Likes' },
]

const summaryState = useAsyncData((params) => getSpacesSummary(params), { default: {} })
const trendState = useAsyncData((params) => getSpacesTrend(params), { default: [] })
const rankState = useAsyncData((params) => getSpacesIncrementalRank(params), { default: { rows: [], total: 0, page: 1, total_pages: 1 } })
const distData = ref([])
const distLoading = ref(false)
const distError = ref(null)

const { dataWithAverage: trendData, annotations: trendAnnotations } = useGrowthTrend(
  computed(() => trendState.data.value || []),
)

const headerSubtitle = computed(() => {
  const d = summaryState.data.value?.last_updated
  if (d) return t(`Data as of ${d}`, `数据截至 ${d}`)
  return t('Explore interactive ML demos and applications', '探索交互式机器学习演示与应用')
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
  return `Rank ${start}-${end} / Total ${formatNumber(data.total)} spaces`
})

const columns = [
  { key: 'rank', label: '#', width: '48px' },
  { key: 'name', label: 'Space' },
  { key: 'sdk', label: 'SDK', width: '100px' },
  { key: 'likes', label: 'Likes', align: 'right', mono: true, format: formatNumber },
  { key: 'likes_delta', label: 'New Likes', align: 'right', mono: true, format: formatNumber },
  { key: 'likes_delta_ratio', label: 'New Likes Ratio', align: 'right', pill: true },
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
    const result = await getSpacesDistribution({ group_by: 'sdk' })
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

function onRowClick(row) {
  const location = buildRepoDetailRoute('spaces', row.name)
  if (location) router.push(location)
}

onMounted(() => { loadSummary(); loadTrend(); loadRank(); loadDistribution() })
</script>
