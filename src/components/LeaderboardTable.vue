<template>
  <div class="card leaderboard" style="padding:0;overflow:hidden">
    <div class="leaderboard-header">
      <h3 class="section-title" style="margin-bottom:0;display:flex;align-items:center;gap:5px">{{ title }}<InfoTip v-if="info" :text="info" /></h3>
      <div v-if="$slots['header-actions']" class="leaderboard-actions">
        <slot name="header-actions" />
      </div>
      <router-link v-if="viewAllLink" :to="viewAllLink" class="view-all">
        View All <span>&rarr;</span>
      </router-link>
    </div>
    <div class="table-wrap">
      <table class="lb-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key"
                :class="col.key === 'name' ? 'th-name' : ''"
                :style="{ textAlign: col.align || 'left', width: col.width, minWidth: col.width }">
              {{ col.key === 'rank' ? '' : col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in rows" :key="idx"
              :class="{ clickable: clickable }"
              @click="clickable && $emit('row-click', row)">
            <td v-for="col in columns" :key="col.key"
                :class="col.mono ? 'col-mono' : ''"
                :style="{ textAlign: col.align || 'left' }">
              <template v-if="col.key === 'rank'">
                <span class="rank-cell" :class="rankBadgeClass(idx)">{{ rankIcon(idx) }}</span>
              </template>
              <template v-else-if="col.key === 'name'">
                <div class="name-cell">
                  <span class="name-main">{{ row[col.key] }}</span>
                  <span v-if="subtitleKey && row[subtitleKey]" class="name-sub">{{ row[subtitleKey] }}</span>
                </div>
              </template>
              <template v-else-if="col.slot">
                <slot :name="col.slot" :row="row" :index="idx" />
              </template>
              <template v-else-if="col.key === 'trend'">
                <span class="trend-badge" :class="trendClass(row[col.key])">
                  {{ trendText(row[col.key]) }}
                </span>
              </template>
              <template v-else-if="col.pill">
                <span class="pill-badge" :class="pillClass(row[col.key])">
                  {{ pillText(row[col.key]) }}
                </span>
              </template>
              <template v-else>
                {{ col.format ? col.format(row[col.key]) : row[col.key] }}
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="page != null && totalPages > 1" class="lb-pagination">
      <PaginationBar
        :current-page="page"
        :total-pages="totalPages"
        @change="$emit('pageChange', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import InfoTip from './InfoTip.vue'
import PaginationBar from './PaginationBar.vue'

const props = defineProps({
  title: { type: String, default: '' },
  viewAllLink: { type: String, default: '' },
  count: { type: String, default: null },
  columns: { type: Array, default: () => [] },
  rows: { type: Array, default: () => [] },
  clickable: { type: Boolean, default: false },
  subtitleKey: { type: String, default: '' },
  page: { type: Number, default: null },
  totalPages: { type: Number, default: 1 },
  info: { type: String, default: '' },
})

defineEmits(['row-click', 'pageChange'])

function rankIcon(idx) {
  if (idx === 0) return '🥇'
  if (idx === 1) return '🥈'
  if (idx === 2) return '🥉'
  return idx + 1
}

function rankBadgeClass(idx) {
  if (idx === 0) return 'rank-gold'
  if (idx === 1) return 'rank-silver'
  if (idx === 2) return 'rank-bronze'
  return 'rank-normal'
}

function trendClass(val) {
  if (val > 0) return 'trend-up'
  if (val < 0) return 'trend-down'
  return 'trend-neutral'
}
function trendText(val) {
  if (val == null) return '—'
  const sign = val > 0 ? '+' : val < 0 ? '−' : ''
  return `${sign}${Math.abs(val).toFixed(1)}%`
}

function pillClass(val) {
  if (val == null) return ''
  if (val > 0) return 'pill-up'
  if (val < 0) return 'pill-down'
  return 'pill-neutral'
}
function pillText(val) {
  if (val == null) return '—'
  const sign = val >= 0 ? '+' : '−'
  return `${sign}${Math.abs(val).toFixed(1)}%`
}
</script>

<style scoped>
.leaderboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 22px 24px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.leaderboard-count {
  font-size: 12px;
  color: var(--text-tertiary);
  margin-left: auto;
  margin-right: 16px;
}
.leaderboard-actions {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  margin-right: 12px;
  min-height: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.leaderboard-actions::before {
  content: '';
  display: none;
}
.leaderboard-actions :deep(.select) {
  min-height: 36px;
  border-radius: 12px;
  background-color: rgba(255, 253, 248, 0.94);
  font-size: 12px;
  padding-top: 8px;
  padding-bottom: 8px;
}
.view-all {
  font-size: 13px;
  font-weight: 700;
  color: var(--primary);
}
.view-all:hover { color: var(--primary-active); }

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

.lb-table {
  width: 100%;
  min-width: max-content;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 14px;
}

.lb-table thead {
  background: var(--surface-dark);
  color: var(--text-inverse);
}

.lb-table thead th {
  padding: 10px 8px;
  font-weight: 700;
  font-size: 13px;
  text-align: center;
  border-bottom: 1px solid rgba(250,249,245,0.14);
  border-right: 1px solid rgba(250,249,245,0.08);
  letter-spacing: 0.08em;
  white-space: nowrap;
  text-transform: uppercase;
}
.lb-table thead th:last-child {
  border-right: none;
}
.th-name {
  text-align: left !important;
  padding-left: 12px !important;
}

.lb-table tbody td {
  padding: 12px 8px;
  font-size: 14px;
  text-align: center;
  border-bottom: 1px solid var(--border-light);
}
.lb-table tbody tr:hover { background: rgba(204, 120, 92, 0.06); }
.lb-table tbody tr.clickable {
  cursor: pointer;
}

.rank-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface-card);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 700;
  transition: transform 0.15s var(--ease);
}
.rank-gold { background: #fef3c7; color: #92400e; }
.rank-silver { background: #f1f5f9; color: #475569; }
.rank-bronze { background: #fde8d0; color: #92400e; }
.rank-normal {}
tr:hover .rank-cell { transform: scale(1.08); }

.name-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}
.name-main {
  font-weight: 700;
  color: var(--text);
  font-size: 14px;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.name-sub {
  font-size: 12px;
  color: var(--text-tertiary);
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.col-mono {
  font-family: inherit;
  font-variant-numeric: proportional-nums;
  font-size: 14px;
  font-weight: 500;
}

.trend-badge {
  display: inline-flex;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.trend-up { background: var(--green-light); color: #2d7c45; }
.trend-down { background: var(--red-light); color: var(--red); }
.trend-neutral { background: var(--orange-light); color: #9a6a22; }

.pill-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.pill-up { background: var(--green-light); color: #2d7c45; }
.pill-down { background: var(--red-light); color: var(--red); }
.pill-neutral { background: var(--orange-light); color: #9a6a22; }

/* Pagination */
.lb-pagination {
  padding: 16px 24px;
  border-top: 1px solid var(--border);
  background: var(--surface);
}
</style>
