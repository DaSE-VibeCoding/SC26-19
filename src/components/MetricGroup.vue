<template>
  <div class="card metric-group">
    <div class="mg-title">
      <span class="mg-accent" :style="{ background: accentColor }"></span>
      <span>{{ title }}</span>
    </div>
    <div class="mg-list">
      <div v-for="(m, i) in metrics" :key="i" class="mg-row">
        <span class="mg-label">{{ m.label }}</span>
        <span class="mg-value">{{ m.value }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  accentColor: { type: String, default: '#f59e0b' },
  metrics: { type: Array, default: () => [] },
})
</script>

<style scoped>
.metric-group { padding: 22px; }
.mg-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 18px;
}
.mg-accent {
  width: 8px;
  height: 16px;
  border-radius: 999px;
  flex-shrink: 0;
}
.mg-list { display: flex; flex-direction: column; }
.mg-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--border-light);
}
.mg-row:last-child { border-bottom: none; }
.mg-label { font-size: 13px; color: var(--text-secondary); }
.mg-value {
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  font-family: var(--font-mono);
}
</style>
