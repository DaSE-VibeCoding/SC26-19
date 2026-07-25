<template>
  <div>
    <PageHeader title="帖子" subtitle="社区讨论和公告">
      <template #filters>
        <FilterSelect v-model="filters.range" :options="rangeOptions" @change="onRangeChange" />
        <FilterSelect v-model="filters.order_by" :options="postSortOptions" @change="onSortChange" />
      </template>
    </PageHeader>

    <AsyncState :loading="summaryState.loading.value" :error="summaryState.error.value" @retry="loadSummary">
      <div class="grid grid-3 gap-20" style="margin-bottom:32px">
        <StatCard label="帖子总数" :value="summaryState.data.value?.total" :delta="summaryState.data.value?.total_delta" />
        <StatCard label="评论总数" :value="summaryState.data.value?.comments" :delta="summaryState.data.value?.comments_delta" />
        <StatCard label="本月新增" :value="summaryState.data.value?.new_month" :delta="summaryState.data.value?.new_delta" />
      </div>
    </AsyncState>

    <AsyncState :loading="trendState.loading.value" :error="trendState.error.value" :height="360" @retry="loadTrend">
      <ActivityChart
        title="帖子增长趋势"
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
        title="帖子排行"
        :columns="columns"
        :rows="rankState.data.value?.rows || []"
        :count="countText"
        subtitle-key="author"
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
import StatCard from '../components/StatCard.vue'
import ActivityChart from '../components/ActivityChart.vue'
import LeaderboardTable from '../components/LeaderboardTable.vue'
import AsyncState from '../components/AsyncState.vue'
import FilterSelect from '../components/FilterSelect.vue'
import { getPostsSummary, getPostsRank, getPostsTrend } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'
import { useGrowthTrend } from '../composables/useGrowthTrend'

const router = useRouter()
const filters = reactive({ range: '30d', order_by: 'num_comments' })
const rankPage = ref(1)

const rangeOptions = [
  { value: '7d', label: '过去 7 天' },
  { value: '30d', label: '过去 30 天' },
  { value: '90d', label: '过去 90 天' },
  { value: 'all', label: '全部' },
]

const postSortOptions = [
  { value: 'num_comments', label: '按评论数' },
  { value: 'total_unique_impressions', label: '按浏览量' },
]

const summaryState = useAsyncData(getPostsSummary, { default: {} })
const trendState = useAsyncData((params) => getPostsTrend(params), { default: [] })
const rankState = useAsyncData(() => {}, { default: { rows: [], total: 0, page: 1, total_pages: 1 } })

const { dataWithAverage: trendData, annotations: trendAnnotations } = useGrowthTrend(
  computed(() => trendState.data.value || []),
  { xKey: 't' },
)

const countText = computed(() => {
  const data = rankState.data.value
  if (!data?.total) return null
  const start = (data.page - 1) * 20 + 1
  const end = Math.min(data.page * 20, data.total)
  return `第 ${start}-${end} 名 / 共 ${formatNumber(data.total)} 个帖子`
})

const columns = [
  { key: 'rank', label: '#', width: '48px' },
  { key: 'name', label: '帖子' },
  { key: 'comments', label: '评论数', align: 'right', mono: true, format: formatNumber },
  { key: 'likes', label: '点赞数', align: 'right', mono: true, format: formatNumber },
]

function loadSummary() { summaryState.execute() }
function loadTrend() { trendState.execute({ range: filters.range }) }
async function loadRank() {
  const params = { order_by: filters.order_by, page: rankPage.value, page_size: 20 }
  rankState.loading.value = true
  rankState.error.value = null
  try {
    rankState.data.value = await getPostsRank(params)
  } catch (e) {
    rankState.error.value = e
  } finally {
    rankState.loading.value = false
  }
}

function onRangeChange() { loadTrend() }
function onSortChange() { rankPage.value = 1; loadRank() }
function onPageChange(p) { rankPage.value = p; loadRank() }

function onRowClick(row) {
  const parts = row.name.split('/')
  if (parts.length >= 2) {
    router.push(`/repo/posts/${parts[0]}/${parts.slice(1).join('/')}`)
  }
}

onMounted(() => { loadSummary(); loadTrend(); loadRank() })
</script>
