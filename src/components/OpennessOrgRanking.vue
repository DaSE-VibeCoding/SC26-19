<template>
  <div class="org-ranking card">
    <div class="section-header org-header">
      <div>
        <h3 class="section-title">Openness Organization Ranking</h3>
        <p class="section-desc">Top organizations from openness_models, ranked by model coverage.</p>
      </div>
      <span class="org-count">{{ rows.length }} orgs</span>
    </div>

    <div class="org-list">
      <div v-for="(org, idx) in rows.slice(0, 12)" :key="org.org_name" class="org-row">
        <span class="org-rank">{{ idx + 1 }}</span>
        <div class="org-main">
          <strong>{{ org.display_name || org.org_name }}</strong>
          <small>{{ org.country }} · {{ org.org_type || 'unknown' }}</small>
        </div>
        <div class="org-metrics">
          <span><b>{{ formatNumber(org.models) }}</b> models</span>
          <span><b>{{ formatNumber(org.likes) }}</b> likes</span>
          <span><b>{{ score(org.avg_openness) }}</b> avg O</span>
          <span><b>{{ score(org.avg_completeness) }}</b> avg L</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { formatNumber } from '../composables/useFormatNumber'

defineProps({
  rows: { type: Array, default: () => [] },
})

function score(value) {
  if (value == null || Number.isNaN(Number(value))) return '-'
  return Number(value).toFixed(2)
}
</script>

<style scoped>
.org-ranking {
  padding: 24px;
  margin-bottom: 32px;
}
.org-header {
  align-items: flex-start;
}
.org-count {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--surface-card);
  color: var(--text-tertiary);
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}
.org-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.org-row {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  padding: 14px;
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: rgba(255, 253, 248, 0.66);
}
.org-rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--primary-soft);
  color: var(--primary-active);
  font-size: 12px;
  font-weight: 900;
}
.org-main {
  min-width: 0;
}
.org-main strong,
.org-main small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.org-main strong {
  color: var(--text);
  font-size: 14px;
}
.org-main small {
  color: var(--text-tertiary);
  font-size: 12px;
}
.org-metrics {
  grid-column: 2;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 2px;
}
.org-metrics span {
  min-width: 0;
  color: var(--text-tertiary);
  font-size: 11px;
  white-space: nowrap;
}
.org-metrics b {
  color: var(--text);
  font-family: var(--font-mono);
}
@media (max-width: 1100px) {
  .org-list { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .org-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
