<template>
  <div>
    <PageHeader title="ModelRank" :subtitle="headerSubtitle">
      <template #filters>
        <FilterSelect v-model="selectedMonth" :options="monthOptions" @change="onMonthChange" />
      </template>
    </PageHeader>

    <AsyncState :loading="summaryLoading" :error="summaryError" @retry="loadSummary">
      <div class="grid grid-3 gap-20" style="margin-bottom:32px">
        <StatCard label="Ranked Models" :info="kpiInfo.total" :value="summaryData?.total" />
        <StatCard label="Avg Score" :info="kpiInfo.avg_score" :value="summaryData?.avg_score" />
        <StatCard label="Top Score" :info="kpiInfo.top_score" :value="summaryData?.max_score" />
      </div>
    </AsyncState>

    <AsyncState :loading="rankState.loading.value" :error="rankState.error.value" :height="400" @retry="loadRank">
      <LeaderboardTable
        title="ModelRank Leaderboard"
        :info="tableInfo"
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
          <FilterSelect v-model="sortBy" :options="modelRankSortOptions" @change="onSortChange" />
        </template>
      </LeaderboardTable>
    </AsyncState>
  </div>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import StatCard from '../components/StatCard.vue'
import LeaderboardTable from '../components/LeaderboardTable.vue'
import AsyncState from '../components/AsyncState.vue'
import FilterSelect from '../components/FilterSelect.vue'
import { getModelRank, getModelRankMonths } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'
import { formatNumber } from '../composables/useFormatNumber'
import { buildRepoDetailRoute } from '../utils/repoRoute'

const router = useRouter()
const sortBy = ref('score_normalized')
const rankPage = ref(1)
const selectedMonth = ref('')
const months = ref([])

const modelRankSortOptions = [
  { value: 'score_normalized', label: 'By Score' },
  { value: 'event_value', label: 'By Event Value' },
  { value: 'n_derivatives', label: 'By Derivatives' },
  { value: 'downloads', label: 'By Downloads' },
  { value: 'likes', label: 'By Likes' },
]

const monthOptions = computed(() => {
  const values = months.value.map(m => ({ value: m, label: m }))
  return values.length ? values : [{ value: '', label: 'Select month...' }]
})

const summaryData = ref(null)
const summaryLoading = ref(false)
const summaryError = ref(null)

const rankState = useAsyncData((params) => getModelRank(params), { default: { rows: [], total: 0, page: 1, total_pages: 1 } })

const headerSubtitle = computed(() => {
  const m = selectedMonth.value
  return m ? `ModelRank scores for ${m}` : 'Monthly model ranking — select a month above'
})

const kpiInfo = computed(() => {
  const m = selectedMonth.value || 'the latest month'
  return {
    total: `Number of models in the ModelRank snapshot for ${m}.`,
    avg_score: `Average graph-normalized ModelRank score for ${m}.`,
    top_score: `Highest graph-normalized ModelRank score for ${m}.`,
  }
})

const tableInfo = computed(() => {
  const m = selectedMonth.value || 'the latest month'
  return `Monthly ranking of models by ModelRank score for ${m} — a composite metric combining usage (downloads/likes), derivative impact (child models), and temporal inheritance.`
})

const countText = computed(() => {
  const data = rankState.data.value
  if (!data?.total) return null
  const start = (data.page - 1) * 20 + 1
  const end = Math.min(data.page * 20, data.total)
  return `Rank ${start}–${end} / Total ${formatNumber(data.total)} models`
})

const columns = [
  { key: 'rank', label: '#', width: '48px' },
  { key: 'name', label: 'Model' },
  { key: 'score_normalized', label: 'Score', align: 'right', mono: true, format: (v) => formatNumber(Math.round(v || 0)) },
  { key: 'n_derivatives', label: 'Derivatives', align: 'right', mono: true, format: formatNumber },
  { key: 'downloads', label: 'Downloads', align: 'right', mono: true, format: formatNumber },
  { key: 'likes', label: 'Likes', align: 'right', mono: true, format: formatNumber },
]

function loadMonths() {
  getModelRankMonths().then(data => {
    months.value = data || []
    if (months.value.length && !selectedMonth.value) {
      selectedMonth.value = months.value[0]
    }
  })
}

function loadSummary() {
  summaryLoading.value = true
  summaryError.value = null
  getModelRank({ sort_by: 'score_normalized', page: 1, page_size: 100, month: selectedMonth.value || undefined }).then(data => {
    const rows = data.rows || []
    if (rows.length) {
      const scores = rows.map(r => r.score_normalized).filter(s => s != null)
      summaryData.value = {
        total: data.total,
        avg_score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
        max_score: Math.round(Math.max(...scores)),
      }
    }
  }).catch(e => {
    summaryError.value = e
  }).finally(() => {
    summaryLoading.value = false
  })
}

function loadRank() {
  rankState.execute({
    sort_by: sortBy.value,
    page: rankPage.value,
    page_size: 20,
    month: selectedMonth.value || undefined,
  })
}

function onMonthChange() { rankPage.value = 1; loadSummary(); loadRank() }
function onSortChange() { rankPage.value = 1; loadRank() }
function onPageChange(p) { rankPage.value = p; loadRank() }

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

  if (author && row?.name) {
    return `/repo/models/${author}/${row.name}`
  }

  return ''
}

function onRowClick(row) {
  const route = buildModelRoute(row)
  if (route) {
    router.push(route)
  }
}

onMounted(() => { loadMonths(); loadSummary(); loadRank() })
</script>

<style scoped>
.grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}
.gap-20 {
  gap: 20px;
}
</style>
