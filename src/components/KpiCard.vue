<template>
  <div class="kpi-card card">
    <span v-if="emoji" class="kpi-emoji">{{ emoji }}</span>
    <div class="kpi-label">
      {{ label }}
      <InfoTip v-if="info" :text="info" />
    </div>
    <div class="kpi-value" :class="{ 'kpi-value--lg': large }">
      {{ formattedValue }}
    </div>
    <div v-if="delta != null" class="kpi-delta" :class="deltaClass">
      {{ deltaText }}
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatNumber } from '../composables/useFormatNumber'
import InfoTip from './InfoTip.vue'

const props = defineProps({
  label: { type: String, default: '' },
  value: { type: [Number, String], default: 0 },
  delta: { type: Number, default: null },
  emoji: { type: String, default: '' },
  large: { type: Boolean, default: false },
  info: { type: String, default: '' },
})

const formattedValue = computed(() => formatNumber(props.value))

const deltaClass = computed(() => {
  if (props.delta == null) return ''
  if (props.delta > 0) return 'delta-up'
  if (props.delta < 0) return 'delta-down'
  return 'delta-neutral'
})

const deltaText = computed(() => {
  if (props.delta == null) return ''
  const sign = props.delta > 0 ? '+' : props.delta < 0 ? '−' : ''
  return `${sign}${Math.abs(props.delta).toFixed(1)}%`
})
</script>

<style scoped>
.kpi-card {
  padding: 26px;
  display: flex;
  flex-direction: column;
  gap: 0;
  position: relative;
  overflow: visible;
  border-radius: var(--radius-lg);
}

.kpi-card::before {
  content: '';
  position: absolute;
  top: 18px;
  right: 18px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background:
    linear-gradient(var(--primary), var(--primary)) center / 18px 2px no-repeat,
    linear-gradient(var(--primary), var(--primary)) center / 2px 18px no-repeat,
    var(--primary-soft);
  opacity: 0.85;
}

.kpi-emoji {
  font-size: 18px;
  margin-bottom: 8px;
}

.kpi-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.kpi-value {
  font-family: var(--font-display);
  font-size: 46px;
  font-weight: 600;
  color: var(--text);
  line-height: 0.98;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  margin-bottom: 16px;
}

.kpi-value--lg {
  font-size: 56px;
}

.kpi-delta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  width: fit-content;
}

.delta-up { background: var(--green-light); color: #2d7c45; }
.delta-down { background: var(--red-light); color: var(--red); }
.delta-neutral { background: var(--orange-light); color: #9a6a22; }
</style>
