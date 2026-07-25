<template>
  <span class="info-tip">
    <svg class="info-tip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 16v-4M12 8h.01"/>
    </svg>
    <span class="info-tip-popup">{{ text }}</span>
  </span>
</template>

<script setup>
defineProps({
  text: { type: String, required: true },
})
</script>

<style scoped>
.info-tip {
  position: relative;
  display: inline-flex;
  align-items: center;
  cursor: help;
  flex-shrink: 0;
}
.info-tip-icon {
  width: 14px;
  height: 14px;
  color: #9ca3af;
  transition: color 0.15s;
}
.info-tip:hover .info-tip-icon {
  color: #6b7280;
}
.info-tip-popup {
  display: none;
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  width: 260px;
  padding: 10px 14px;
  background: #1a2332;
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
  border-radius: 8px;
  z-index: 100;
  pointer-events: none;
  white-space: normal;
  text-transform: none;
  letter-spacing: normal;
}
.info-tip-popup::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 6px solid transparent;
  border-top-color: #1a2332;
}
.info-tip:hover .info-tip-popup {
  display: block;
}
</style>
