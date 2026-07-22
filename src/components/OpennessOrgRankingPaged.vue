<template>
  <div class="org-ranking card">
    <div class="section-header org-header">
      <div>
        <h3 class="section-title">Openness Organization Ranking</h3>
        <p class="section-desc">Organizations ranked by model scale, engagement, and average openness indicators.</p>
      </div>
      <span class="org-count">{{ rows.length }} orgs</span>
    </div>

    <div class="org-table-scroll">
      <table class="table org-table">
        <thead>
          <tr>
            <th class="rank-col">#</th>
            <th
              v-for="column in columns"
              :key="column.key"
              :style="{ width: column.width, textAlign: column.align || 'left' }"
              @click="toggleSort(column.key)"
            >
              {{ column.label }}
              <span class="sort-icon" :class="{ active: sortKey === column.key }">
                {{ sortKey === column.key ? (sortDir === 'asc' ? '↑' : '↓') : '⇅' }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(org, idx) in pagedRows" :key="org.org_name">
            <td class="rank-cell">{{ pageStart + idx + 1 }}</td>
            <td class="org-name-cell">
              <strong>{{ org.display_name || org.org_name }}</strong>
            </td>
            <td><span class="org-type">{{ org.org_type || 'unknown' }}</span></td>
            <td class="country-cell">{{ org.country || 'Global' }}</td>
            <td class="number-cell">{{ formatNumber(org.models) }}</td>
            <td class="number-cell">{{ formatNumber(org.downloads) }}</td>
            <td class="number-cell">{{ formatNumber(org.likes) }}</td>
            <td class="number-cell">{{ score(org.avg_openness) }}</td>
            <td class="number-cell">{{ score(org.avg_completeness) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="org-pagination">
      <PaginationBar :current-page="page" :total-pages="totalPages" @change="page = $event" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { formatNumber } from '../composables/useFormatNumber'
import PaginationBar from './PaginationBar.vue'

const props = defineProps({
  rows: { type: Array, default: () => [] },
})

const columns = [
  { key: 'org_name', label: 'Organization', width: '23%' },
  { key: 'org_type', label: 'Type', width: '11%' },
  { key: 'country', label: 'Country', width: '12%' },
  { key: 'models', label: 'Models', width: '10%', align: 'right' },
  { key: 'downloads', label: 'Downloads', width: '13%', align: 'right' },
  { key: 'likes', label: 'Likes', width: '10%', align: 'right' },
  { key: 'avg_openness', label: 'Avg O', width: '9%', align: 'right' },
  { key: 'avg_completeness', label: 'Avg L', width: '9%', align: 'right' },
]

const pageSize = 12
const page = ref(1)
const sortKey = ref('models')
const sortDir = ref('desc')

const sortedRows = computed(() => {
  const direction = sortDir.value === 'asc' ? 1 : -1
  return [...props.rows].sort((a, b) => {
    const left = a?.[sortKey.value]
    const right = b?.[sortKey.value]
    if (left == null) return 1
    if (right == null) return -1
    if (!Number.isNaN(Number(left)) && !Number.isNaN(Number(right))) {
      const difference = (Number(left) - Number(right)) * direction
      if (difference) return difference
    } else {
      const difference = String(left).localeCompare(String(right)) * direction
      if (difference) return difference
    }
    return String(a.display_name || a.org_name).localeCompare(String(b.display_name || b.org_name))
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(sortedRows.value.length / pageSize)))
const pageStart = computed(() => (page.value - 1) * pageSize)
const pagedRows = computed(() => sortedRows.value.slice(pageStart.value, pageStart.value + pageSize))

function score(value) {
  if (value == null || Number.isNaN(Number(value))) return '-'
  return Number(value).toFixed(2)
}

function toggleSort(key) {
  if (sortKey.value === key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  else { sortKey.value = key; sortDir.value = 'desc' }
  page.value = 1
}

watch(() => props.rows, () => { page.value = 1 })
watch(totalPages, (next) => { if (page.value > next) page.value = next })
</script>

<style scoped>
.org-ranking { padding: 24px; margin-bottom: 32px; min-width: 0; }
.org-header { align-items: flex-start; margin-bottom: 14px; }
.org-count { display: inline-flex; align-items: center; height: 30px; padding: 0 10px; border-radius: 8px; background: var(--surface-card); color: var(--text-tertiary); font-size: 12px; font-weight: 800; white-space: nowrap; }
.org-table-scroll { max-height: 468px; overflow-x: hidden; overflow-y: auto; scrollbar-width: thin; }
.org-table { width: 100%; max-width: 100%; table-layout: fixed; }
.org-table thead { position: sticky; top: 0; z-index: 2; }
.org-table th { padding: 10px 8px; background: var(--surface); box-shadow: 0 1px 0 var(--border-light); color: var(--text-secondary); font-size: 13px; font-weight: 650; cursor: pointer; white-space: nowrap; }
.org-table td { padding: 10px 8px; color: var(--text-secondary); font-size: 14px; vertical-align: middle; }
.org-table tbody tr:hover { background: rgba(204, 120, 92, 0.045); }
.rank-col { width: 38px; text-align: center; cursor: default !important; }
.rank-cell { color: var(--text-tertiary) !important; font-weight: 650; text-align: center; font-variant-numeric: tabular-nums; }
.org-name-cell { overflow: hidden; }
.org-name-cell strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.org-name-cell strong { color: var(--text); font-size: 14px; font-weight: 650; }
.org-type { display: inline-flex; max-width: 100%; padding: 3px 7px; overflow: hidden; border-radius: 6px; background: var(--bg-tertiary); color: var(--text-secondary); font-size: 10px; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.country-cell { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.number-cell { color: var(--text-secondary) !important; font-family: inherit; text-align: right; font-variant-numeric: proportional-nums; font-weight: 500; }
.sort-icon { margin-left: 3px; color: var(--text-tertiary); font-size: 10px; }
.sort-icon.active { color: var(--primary); }
.org-pagination { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-light); }
@media (max-width: 700px) {
  .org-ranking { padding: 18px; }
  .org-header { gap: 10px; }
}
</style>
