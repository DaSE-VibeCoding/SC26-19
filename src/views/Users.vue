<template>
  <div>
    <PageHeader title="用户" subtitle="用户活动和增长指标">
      <template #filters>
        <select class="select" v-model="filters.range" @change="onRangeChange">
          <option value="7d">过去7天</option>
          <option value="30d">过去30天</option>
          <option value="90d">过去90天</option>
          <option value="all">全部</option>
        </select>
      </template>
    </PageHeader>

    <AsyncState :loading="summaryState.loading.value" :error="summaryState.error.value" @retry="loadSummary">
      <div class="grid grid-3 gap-20" style="margin-bottom:32px">
        <StatCard label="用户总数" :value="summaryState.data.value?.total" :delta="summaryState.data.value?.total_delta" />
        <StatCard label="组织数" :value="summaryState.data.value?.orgs" :delta="summaryState.data.value?.orgs_delta" />
        <StatCard label="本月新增" :value="summaryState.data.value?.new_month" :delta="summaryState.data.value?.new_delta" />
      </div>
    </AsyncState>

    <AsyncState :loading="trendState.loading.value" :error="trendState.error.value" :height="360" @retry="loadTrend">
      <ActivityChart
        title="用户增长趋势"
        :tabs="[]"
        :data="trendState.data.value || []"
        xKey="t"
        :yKeys="['count']"
        :seriesNames="['用户总数']"
        style="margin-bottom:32px"
      />
    </AsyncState>

    <AsyncState :loading="rankState.loading.value" :error="rankState.error.value" :height="400" @retry="loadRank">
      <LeaderboardTable
        title="用户排行"
        :columns="columns"
        :rows="rankState.data.value?.rows || []"
        :count="countText"
        :page="rankPage"
        :total-pages="rankState.data.value?.total_pages || 1"
        @page-change="onPageChange"
      />
    </AsyncState>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, computed } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import StatCard from '../components/StatCard.vue'
import ActivityChart from '../components/ActivityChart.vue'
import LeaderboardTable from '../components/LeaderboardTable.vue'
import AsyncState from '../components/AsyncState.vue'
import { getUsersSummary, getUsersRank, getUsersTrend } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'

const filters = reactive({ range: '30d' })
const rankPage = ref(1)

const summaryState = useAsyncData(getUsersSummary, { default: {} })
const trendState = useAsyncData((params) => getUsersTrend(params), { default: [] })
const rankState = useAsyncData(() => {}, { default: { rows: [], total: 0, page: 1, total_pages: 1 } })

const countText = computed(() => {
  const data = rankState.data.value
  if (!data?.total) return null
  const start = (data.page - 1) * 20 + 1
  const end = Math.min(data.page * 20, data.total)
  return `第 ${start}–${end} 名 / 共 ${formatNumber(data.total)} 个用户`
})

const columns = [
  { key: 'rank', label: '#', width: '48px' },
  { key: 'name', label: '用户' },
  { key: 'contributions', label: '关注者', align: 'right', mono: true, format: formatNumber },
  { key: 'trend', label: '趋势', align: 'right' },
]

function loadSummary() { summaryState.execute() }
function loadTrend() { trendState.execute({ range: filters.range }) }
async function loadRank() {
  const params = { page: rankPage.value, page_size: 20 }
  rankState.loading.value = true
  rankState.error.value = null
  try {
    rankState.data.value = await getUsersRank(params)
  } catch (e) {
    rankState.error.value = e
  } finally {
    rankState.loading.value = false
  }
}

function onRangeChange() { loadTrend() }
function onPageChange(p) { rankPage.value = p; loadRank() }

onMounted(() => { loadSummary(); loadTrend(); loadRank() })
</script>
