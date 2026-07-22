<template>
  <div class="summary-row">
    <div v-for="(card, idx) in cards" :key="idx" class="card summary-card">
      <div class="sc-header">
        <span class="sc-emoji">{{ card.emoji }}</span>
        <span class="sc-label">{{ card.label }}</span>
      </div>
      <div class="sc-value">{{ formattedValue(card.value) }}</div>
      <div v-if="card.subtitle" class="sc-subtitle">{{ card.subtitle }}</div>
    </div>
  </div>
</template>

<script setup>
import { formatNumber } from '../composables/useFormatNumber'

defineProps({
  cards: { type: Array, default: () => [] },
})

function formattedValue(val) {
  return typeof val === 'number' ? formatNumber(val) : val
}
</script>

<style scoped>
.summary-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
.summary-card {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sc-header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sc-emoji { font-size: 18px; }
.sc-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}
.sc-value {
  font-family: var(--font-display);
  font-size: 38px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.sc-subtitle {
  font-size: 12px;
  color: var(--text-tertiary);
}

@media (max-width: 1024px) {
  .summary-row { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 640px) {
  .summary-row { grid-template-columns: 1fr; }
}
</style>
