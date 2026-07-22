<template>
  <div v-if="loading" class="async-loading">
    <div class="skeleton-pulse" :style="{ height: height + 'px' }"></div>
  </div>
  <div v-else-if="error" class="async-error">
    <div class="error-content">
      <span class="error-icon">&#x26A0;</span>
      <span class="error-text">{{ error.message || 'Failed to load data' }}</span>
      <button class="btn btn-sm" @click="$emit('retry')">Retry</button>
    </div>
  </div>
  <slot v-else />
</template>

<script setup>
defineProps({
  loading: { type: Boolean, default: false },
  error: { type: Object, default: null },
  height: { type: Number, default: 120 },
})
defineEmits(['retry'])
</script>

<style scoped>
.async-loading { padding: 24px; }
.skeleton-pulse {
  background: linear-gradient(90deg, var(--bg-secondary) 25%, var(--bg-tertiary, #efe9de) 50%, var(--bg-secondary) 75%);
  background-size: 200% 100%;
  animation: pulse 1.5s ease-in-out infinite;
  border-radius: var(--radius, 8px);
}
@keyframes pulse {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.async-error {
  padding: 24px;
  display: flex;
  justify-content: center;
}
.error-content {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 24px;
  background: var(--red-light);
  border: 1px solid color-mix(in srgb, var(--red) 24%, var(--border));
  border-radius: var(--radius, 8px);
  color: var(--red);
  font-size: 13px;
}
.error-icon { font-size: 18px; }
.error-text { flex: 1; }
</style>
