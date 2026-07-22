<template>
  <div class="page-header">
    <div class="page-header-copy">
      <span class="page-eyebrow">OpenGauge Intelligence</span>
      <h1 class="page-title">{{ title }}</h1>
      <p v-if="subtitle" class="page-subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.filters" class="page-header-filters" aria-label="Page filters">
      <span class="filter-label">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 7h4M14 7h6M10 5v4M4 17h7M17 17h3M13 15v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="11" cy="7" r="2" stroke="currentColor" stroke-width="2"/>
          <circle cx="14" cy="17" r="2" stroke="currentColor" stroke-width="2"/>
        </svg>
      </span>
      <div class="filter-controls">
        <slot name="filters" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  margin-bottom: 32px;
  padding: 28px 0 10px;
}
.page-header-copy {
  min-width: 0;
}
.page-eyebrow {
  display: inline-flex;
  align-items: center;
  margin-bottom: 10px;
  color: var(--primary-active);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.page-header-filters {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0;
  min-height: 0;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
.filter-label {
  display: none;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 10px 0 11px;
  color: var(--primary-active);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}
.filter-label svg {
  width: 15px;
  height: 15px;
}
.filter-controls {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.page-header-filters :slotted(.select),
.page-header-filters :slotted(.btn),
.page-header-filters :slotted(.pill) {
  min-height: 34px;
  border-radius: 12px;
  background-color: rgba(255, 253, 248, 0.92);
  border-color: rgba(230, 223, 216, 0.95);
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
  box-shadow: 0 1px 0 rgba(20, 20, 19, 0.04);
}
.page-header-filters :slotted(.select) {
  padding-top: 7px;
  padding-bottom: 7px;
  padding-left: 34px;
  padding-right: 34px;
}
.page-header-filters :slotted(.select:hover),
.page-header-filters :slotted(.btn:hover),
.page-header-filters :slotted(.pill:hover) {
  background: var(--surface);
  border-color: color-mix(in srgb, var(--primary) 34%, var(--border));
}
.page-header-filters :slotted(.select:focus),
.page-header-filters :slotted(.input:focus) {
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.12);
}
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: stretch;
    padding-top: 16px;
  }
  .page-header-filters {
    width: 100%;
    justify-content: flex-start;
    flex-wrap: wrap;
  }
  .filter-controls { flex-wrap: wrap; }
}
</style>
