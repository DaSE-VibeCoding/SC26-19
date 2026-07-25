<template>
  <div class="card dist-card">
    <div class="dist-header">
      <div>
        <h3 class="chart-title">{{ title }}</h3>
        <p v-if="subtitle" class="chart-sub">{{ subtitle }}</p>
      </div>
    </div>

    <AsyncState :loading="loading" :error="error" :height="height" @retry="$emit('retry')">
      <div v-if="rows.length" class="task-table-wrap">
        <table class="task-table">
          <thead>
            <tr>
              <th class="rank-col">Rank</th>
              <th>{{ itemLabel }}</th>
              <th class="num-col">{{ valueLabel }}</th>
              <th class="share-col">Share</th>
              <th>Distribution</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in pagedRows" :key="row.name">
              <td class="rank-cell">{{ row.rank }}</td>
              <td class="item-name">{{ row.name }}</td>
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

    <div v-if="rows.length" class="task-footer">
      <span>Showing all {{ rows.length }} {{ footerLabel }}</span>
      <div class="task-pages">
        <button :disabled="page === 1" @click="page--">&lt;</button>
        <button
          v-for="p in pageButtons"
          :key="p.key"
          :class="{ active: p.value === page, dots: p.dots }"
          :disabled="p.dots"
          @click="!p.dots && (page = p.value)"
        >{{ p.label }}</button>
        <button :disabled="page === totalPages" @click="page++">&gt;</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import AsyncState from './AsyncState.vue'
import { formatNumber } from '../composables/useFormatNumber'

defineEmits(['retry'])

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  data: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: [Object, String, Error], default: null },
  itemLabel: { type: String, default: 'Category' },
  valueLabel: { type: String, default: 'Items' },
  footerLabel: { type: String, default: 'categories' },
  pageSize: { type: Number, default: 10 },
  height: { type: Number, default: 280 },
})

const page = ref(1)

const total = computed(() => props.data.reduce((sum, d) => sum + (Number(d.value) || 0), 0))
const max = computed(() => Math.max(...props.data.map(d => Number(d.value) || 0), 1))

const rows = computed(() => props.data.map((d, i) => {
  const value = Number(d.value) || 0
  const share = total.value ? value / total.value : 0
  return {
    rank: i + 1,
    name: d.name || 'Unknown',
    value,
    shareText: `${(share * 100).toFixed(1)}%`,
    barWidth: Math.max(0.5, (value / max.value) * 100),
  }
}))

const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / props.pageSize)))
const pagedRows = computed(() => {
  const start = (page.value - 1) * props.pageSize
  return rows.value.slice(start, start + props.pageSize)
})

const pageButtons = computed(() => {
  const total = totalPages.value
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

watch(() => props.data, () => { page.value = 1 })
watch(totalPages, (total) => {
  if (page.value > total) page.value = total
})
</script>

<style scoped>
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
  font-weight: 650;
}
.task-table td {
  color: #3d3d3a;
  font-size: 14px;
  font-weight: 450;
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
.item-name {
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
  .dist-header,
  .task-footer {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
