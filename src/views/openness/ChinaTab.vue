<template>
  <div class="china-tab">
    <div v-if="loading" class="loading-state">加载中...</div>
    <template v-else-if="orgs.length">
      <!-- Summary Cards -->
      <SummaryCardRow :cards="summaryCards" />

      <!-- Two Tables Side by Side -->
      <div class="china-grid" style="margin-top:24px">
        <OrgTable
          title="📏 规模与高层级"
          :columns="scaleColumns"
          :rows="orgs"
          showRank
          defaultSort="model_count"
          defaultSortDir="desc"
        >
          <template #cell-org="{ row }">
            <span v-if="countryCode(row.country)" class="fi org-flag" :class="'fi-' + countryCode(row.country)"></span>{{ row.org }}
          </template>
        </OrgTable>
        <OrgTable
          title="🟢 开放性与综合"
          :columns="openColumns"
          :rows="orgs"
          showRank
          defaultSort="o2_o3_ratio"
          defaultSortDir="desc"
        >
          <template #cell-org="{ row }">
            <span v-if="countryCode(row.country)" class="fi org-flag" :class="'fi-' + countryCode(row.country)"></span>{{ row.org }}
          </template>
        </OrgTable>
      </div>
    </template>
    <div v-else class="empty-state">暂无数据</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getOpennessChina } from '../../api/stats'
import { formatNumber } from '../../composables/useFormatNumber'
import { countryCode } from '../../composables/useCountryFlag'
import SummaryCardRow from '../../components/SummaryCardRow.vue'
import OrgTable from '../../components/OrgTable.vue'

const loading = ref(true)
const data = ref({})
const orgs = computed(() => (data.value.orgs || []).map(o => ({
  ...o,
  org: o.org_name || o.org,
  country: o.country || '',
  max_openness: o.top_openness || o.max_openness,
})))

const summaryCards = computed(() => [
  { emoji: '📦', label: '中国模型总数', value: formatNumber(data.value.total_models) },
  { emoji: '🏢', label: '中国机构数', value: formatNumber(data.value.total_orgs) },
  { emoji: '🟢', label: '开放性占比', value: ((data.value.open_ratio || 0) * 100).toFixed(1) + '%' },
  { emoji: '⭐', label: 'L3-L5数量', value: formatNumber(data.value.l3_l5_count) },
])

const scaleColumns = [
  { key: 'org', label: '机构', sortable: true, width: '16%' },
  { key: 'org_type', label: '类型', sortable: true, width: '10%' },
  { key: 'model_count', label: '模型数', align: 'right', format: formatNumber, sortable: true, width: '9%' },
  { key: 'l1_count', label: 'L1', align: 'right', format: formatNumber, sortable: true, width: '5%' },
  { key: 'l2_count', label: 'L2', align: 'right', format: formatNumber, sortable: true, width: '5%' },
  { key: 'l3_count', label: 'L3', align: 'right', format: formatNumber, sortable: true, width: '5%' },
  { key: 'l4_count', label: 'L4', align: 'right', format: formatNumber, sortable: true, width: '5%' },
  { key: 'l5_count', label: 'L5', align: 'right', format: formatNumber, sortable: true, width: '5%' },
  { key: 'likes', label: 'Likes', align: 'right', format: formatNumber, sortable: true, width: '20%' },
  { key: 'downloads', label: 'Downloads', align: 'right', format: formatNumber, sortable: true, width: '20%' },
]

const openColumns = [
  { key: 'org', label: '机构', sortable: true, width: '22%' },
  { key: 'org_type', label: '类型', sortable: true, width: '16%' },
  { key: 'o2_o3_ratio', label: 'O2-O3占比', align: 'right', format: v => ((v || 0) * 100).toFixed(1) + '%', sortable: true, width: '16%' },
  { key: 'max_openness', label: '最高开放等级', sortable: true, width: '14%' },
  { key: 'likes', label: 'Likes', align: 'right', format: formatNumber, sortable: true, width: '16%' },
  { key: 'downloads', label: 'Downloads', align: 'right', format: formatNumber, sortable: true, width: '16%' },
]

onMounted(async () => {
  try {
    data.value = await getOpennessChina()
  } catch { /* empty */ }
  loading.value = false
})
</script>

<style scoped>
.china-tab { animation: fadeIn 0.35s var(--ease) both; }
.loading-state, .empty-state {
  text-align: center; padding: 60px 0;
  color: var(--text-tertiary); font-size: 15px;
}
.china-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.china-grid :deep(.org-table-wrap) {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.china-grid :deep(.org-table-scroll) {
  flex: 1;
  min-height: 0;
  max-height: 460px;
}
.china-grid :deep(.org-table) {
  min-width: 0;
}
.org-flag { font-size: 14px; margin-right: 6px; vertical-align: middle; }
@media (max-width: 1024px) {
  .china-grid { grid-template-columns: 1fr; }
}
</style>
