<template>
  <div v-if="totalPages > 1" class="og-pagination">
    <div class="og-pagination__track">
      <button
        class="og-pagination__btn"
        :disabled="currentPage <= 1"
        title="First page"
        @click="$emit('change', 1)"
      >
        «
      </button>
      <button
        class="og-pagination__btn"
        :disabled="currentPage <= 1"
        title="Previous page"
        @click="$emit('change', currentPage - 1)"
      >
        ‹
      </button>
      <template v-for="(item, index) in visiblePages" :key="`${item}-${index}`">
        <span v-if="item === null" class="og-pagination__ellipsis">…</span>
        <button
          v-else
          class="og-pagination__btn"
          :class="{ 'og-pagination__btn--active': item === currentPage }"
          @click="$emit('change', item)"
        >
          {{ item }}
        </button>
      </template>
      <button
        class="og-pagination__btn"
        :disabled="currentPage >= totalPages"
        title="Next page"
        @click="$emit('change', currentPage + 1)"
      >
        ›
      </button>
      <button
        class="og-pagination__btn"
        :disabled="currentPage >= totalPages"
        title="Last page"
        @click="$emit('change', totalPages)"
      >
        »
      </button>
    </div>
    <span v-if="summary" class="og-pagination__summary">{{ summary }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: { type: Number, required: true },
  totalPages: { type: Number, required: true },
  summary: { type: String, default: '' },
  windowSize: { type: Number, default: 7 },
})

defineEmits(['change'])

const visiblePages = computed(() => {
  const total = Math.max(1, props.totalPages)
  const current = Math.min(Math.max(1, props.currentPage), total)
  if (total <= props.windowSize + 2) {
    return Array.from({ length: total }, (_, index) => index + 1)
  }

  const radius = Math.max(1, Math.floor(props.windowSize / 2))
  let start = Math.max(2, current - radius)
  let end = Math.min(total - 1, current + radius)

  if (current <= radius + 2) {
    start = 2
    end = Math.min(total - 1, props.windowSize)
  }
  if (current >= total - radius - 1) {
    end = total - 1
    start = Math.max(2, total - props.windowSize + 1)
  }

  const pages = [1]
  if (start > 2) pages.push(null)
  for (let page = start; page <= end; page += 1) pages.push(page)
  if (end < total - 1) pages.push(null)
  pages.push(total)
  return pages
})
</script>

<style scoped>
.og-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}

.og-pagination__track {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.og-pagination__btn {
  min-width: 44px;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: rgba(255, 253, 248, 0.92);
  color: var(--text);
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 0 rgba(20, 20, 19, 0.02);
  transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease, transform 0.16s ease;
}

.og-pagination__btn:hover:not(:disabled):not(.og-pagination__btn--active) {
  border-color: color-mix(in srgb, var(--primary) 45%, var(--border));
  background: var(--surface);
  color: var(--primary-active);
  transform: translateY(-1px);
}

.og-pagination__btn:disabled {
  opacity: 0.42;
  cursor: default;
  transform: none;
}

.og-pagination__btn--active {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--text-inverse);
  box-shadow: 0 10px 24px rgba(204, 120, 92, 0.18);
}

.og-pagination__ellipsis {
  min-width: 18px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 15px;
  font-weight: 800;
}

.og-pagination__summary {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

@media (max-width: 760px) {
  .og-pagination {
    justify-content: center;
  }

  .og-pagination__track {
    justify-content: center;
    gap: 8px;
  }

  .og-pagination__btn {
    min-width: 40px;
    height: 40px;
    padding: 0 12px;
    border-radius: 12px;
  }
}
</style>
