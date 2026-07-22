<template>
  <div class="card org-table-wrap">
    <h3 v-if="title" class="section-title">{{ title }}</h3>
    <div class="org-table-scroll">
    <table class="table org-table">
      <thead>
        <tr>
          <th v-if="showRank" style="width:32px">#</th>
          <th
            v-for="col in columns"
            :key="col.key"
            :style="{ textAlign: col.align || 'left', width: col.width, cursor: col.sortable ? 'pointer' : 'default' }"
            @click="col.sortable && toggleSort(col.key)"
          >
            {{ col.label }}
            <span v-if="col.sortable" class="sort-icon">
              <template v-if="sortKey === col.key">{{ sortDir === 'asc' ? '↑' : '↓' }}</template>
              <template v-else>⇅</template>
            </span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, idx) in sortedRows"
          :key="idx"
          class="org-row"
          @click="$emit('row-click', row)"
        >
          <td v-if="showRank" class="rank-cell">{{ idx + 1 }}</td>
          <td
            v-for="col in columns"
            :key="col.key"
            :style="{ textAlign: col.align || 'left' }"
            class="truncate-cell"
          >
            <slot :name="'cell-' + col.key" :row="row" :value="row[col.key]" :col="col">
              {{ col.format ? col.format(row[col.key]) : row[col.key] }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  columns: { type: Array, default: () => [] },
  rows: { type: Array, default: () => [] },
  showRank: { type: Boolean, default: false },
  defaultSort: { type: String, default: '' },
  defaultSortDir: { type: String, default: 'desc' },
})

defineEmits(['row-click'])

const sortKey = ref(props.defaultSort)
const sortDir = ref(props.defaultSortDir)

function toggleSort(key) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = 'desc'
  }
}

const sortedRows = computed(() => {
  if (!sortKey.value) return props.rows
  const dir = sortDir.value === 'asc' ? 1 : -1
  return [...props.rows].sort((a, b) => {
    const va = a[sortKey.value]
    const vb = b[sortKey.value]
    if (va == null) return 1
    if (vb == null) return -1
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
    return String(va).localeCompare(String(vb)) * dir
  })
})
</script>

<style scoped>
.org-table-wrap {
  padding: 24px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.org-table-scroll {
  overflow: auto;
  flex: 1;
  min-height: 0;
}
.org-table {
  table-layout: fixed;
  width: 100%;
}
.org-table-scroll :deep(thead) {
  position: sticky;
  top: 0;
  z-index: 2;
}
.org-table-scroll :deep(thead th) {
  background: var(--surface);
  box-shadow: 0 1px 0 var(--border-light);
}
.org-table-scroll :deep(th),
.org-table-scroll :deep(td) {
  padding: 6px 6px;
  font-size: 12px;
}
.rank-cell {
  text-align: center;
  color: var(--text-tertiary);
  font-weight: 600;
  font-size: 12px;
}
.org-row { cursor: pointer; }
.sort-icon {
  font-size: 10px;
  margin-left: 3px;
  color: var(--text-tertiary);
}
.truncate-cell {
  word-break: break-word;
  overflow-wrap: break-word;
  line-height: 1.35;
}
</style>
