<template>
  <div class="stat-card" :class="[accentClass]">
    <!-- Water wave decoration (水滴效果) -->
    <div class="wave-decoration">
      <svg class="wave-svg" viewBox="0 0 400 120" preserveAspectRatio="none">
        <path class="wave-path wave-path-1"
          d="M0,60 C80,30 160,90 240,60 C320,30 400,90 400,60 L400,120 L0,120 Z"
          fill="currentColor" opacity="0.06" />
        <path class="wave-path wave-path-2"
          d="M0,70 C100,40 200,100 300,70 C350,55 400,80 400,70 L400,120 L0,120 Z"
          fill="currentColor" opacity="0.04" />
      </svg>
    </div>

    <!-- Top accent bar -->
    <span class="stat-bar"></span>

    <!-- Circular progress ring (delta indicator) -->
    <div v-if="delta != null" class="stat-ring-wrap">
      <svg class="stat-ring" viewBox="0 0 44 44" width="44" height="44">
        <circle cx="22" cy="22" r="19" fill="none" :stroke="ringTrackColor" stroke-width="2.5" />
        <circle cx="22" cy="22" r="19" fill="none" :stroke="ringColor" stroke-width="3"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="ringOffset"
          stroke-linecap="round"
          transform="rotate(-90 22 22)"
          class="ring-fill" />
      </svg>
      <span class="ring-label" :class="['ring-label--' + deltaSign]">
        {{ delta > 0 ? '+' : '' }}{{ Math.abs(delta).toFixed(0) }}%
      </span>
    </div>

    <div class="stat-body">
      <!-- Emoji -->
      <span v-if="emoji" class="stat-emoji">{{ emoji }}</span>

      <!-- Label row -->
      <span class="stat-label-row">
        <span class="stat-label">{{ label }}</span>
        <InfoTip v-if="info" :text="info" />
      </span>

      <!-- Value -->
      <span class="stat-value" :class="{ 'stat-value--lg': large }">
        {{ formattedValue }}
      </span>

      <!-- Delta text -->
      <span v-if="delta != null" class="stat-delta-text" :class="['stat-delta-text--' + deltaSign]">
        {{ deltaText }}
      </span>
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
  accent: { type: String, default: 'blue' },
})

const formattedValue = computed(() => formatNumber(props.value))

const deltaSign = computed(() => {
  if (props.delta == null) return ''
  if (props.delta > 0) return 'up'
  if (props.delta < 0) return 'down'
  return 'neutral'
})

const deltaText = computed(() => {
  if (props.delta == null) return ''
  const sign = props.delta > 0 ? '+' : ''
  return `${sign}${props.delta.toFixed(1)}% from last period`
})

const circumference = 2 * Math.PI * 19
const ringOffset = computed(() => {
  if (props.delta == null) return 0
  const clamped = Math.min(Math.abs(props.delta) / 100, 1)
  return circumference * (1 - clamped)
})

const accentClass = computed(() => {
  const valid = ['blue', 'green', 'amber', 'violet', 'rose', 'cyan', 'orange', 'teal']
  if (valid.includes(props.accent)) return 'stat-card--' + props.accent
  return 'stat-card--blue'
})

const ringColor = computed(() => {
  const colors = {
    blue: '#cc785c', green: '#10b981', amber: '#f59e0b',
    violet: '#8b5cf6', rose: '#f43f5e', cyan: '#06b6d4',
    orange: '#f97316', teal: '#14b8a6',
  }
  return colors[props.accent] || '#cc785c'
})

const ringTrackColor = computed(() => {
  const colors = {
    blue: '#f8dfd6', green: '#d1fae5', amber: '#fef3c7',
    violet: '#ede9fe', rose: '#ffe4e6', cyan: '#cffafe',
    orange: '#ffedd5', teal: '#ccfbf1',
  }
  return colors[props.accent] || '#f8dfd6'
})
</script>

<style scoped>
.stat-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  padding: 22px 24px 24px;
  border-radius: var(--radius-lg);
  background: var(--card-bg);
  border: 1px solid var(--border);
  /* overflow hidden removed for InfoTip visibility */
  transition: box-shadow 0.25s var(--ease), transform 0.25s var(--ease);
}

.stat-card:hover {
  box-shadow: 0 8px 28px var(--shadow);
  transform: translateY(-2px);
}

/* Water wave decoration */
.wave-decoration {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  pointer-events: none;
}

.wave-svg {
  width: 100%;
  height: 100%;
}

.wave-path-1 {
  animation: wave-drift 6s ease-in-out infinite alternate;
}

.wave-path-2 {
  animation: wave-drift 8s ease-in-out infinite alternate-reverse;
}

@keyframes wave-drift {
  0% { transform: translateX(-5%) scaleY(1); }
  100% { transform: translateX(5%) scaleY(1.1); }
}

/* Accent bar */
.stat-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
}

/* Ring */
.stat-ring-wrap {
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin-right: 16px;
  margin-top: 2px;
}

.stat-ring {
  display: block;
}

.ring-fill {
  transition: stroke-dashoffset 0.6s var(--ease);
}

.ring-label {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
  font-family: 'Inter', system-ui, sans-serif;
}

.ring-label--up { color: #059669; }
.ring-label--down { color: #dc2626; }
.ring-label--neutral { color: #d97706; }

/* Body */
.stat-body { flex: 1; min-width: 0; }

.stat-emoji {
  display: inline-block;
  font-size: 20px;
  line-height: 1;
  margin-bottom: 4px;
}

.stat-label-row {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 6px;
}

.stat-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.stat-value {
  display: block;
  font-size: 38px;
  font-weight: 800;
  color: var(--text);
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  line-height: 1.1;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
  margin-bottom: 6px;
}

.stat-value--lg { font-size: 46px; }

.stat-delta-text {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 0;
}

.stat-delta-text--up { color: #059669; }
.stat-delta-text--down { color: #dc2626; }
.stat-delta-text--neutral { color: #d97706; }

/* Accent color variants */
.stat-card--blue .stat-bar { background: linear-gradient(90deg, #cc785c, #e8a55a); }
.stat-card--blue { background: linear-gradient(135deg, #fff7ed 0%, #ffffff 60%); }
.stat-card--blue:hover { border-color: #e6c5b8; box-shadow: 0 8px 28px rgba(204,120,92,0.13); }

.stat-card--green .stat-bar { background: linear-gradient(90deg, #10b981, #34d399); }
.stat-card--green { background: linear-gradient(135deg, #ecfdf5 0%, #ffffff 60%); }
.stat-card--green:hover { border-color: #6ee7b7; box-shadow: 0 8px 28px rgba(16,185,129,0.12); }

.stat-card--amber .stat-bar { background: linear-gradient(90deg, #f59e0b, #fbbf24); }
.stat-card--amber { background: linear-gradient(135deg, #fffbeb 0%, #ffffff 60%); }
.stat-card--amber:hover { border-color: #fcd34d; box-shadow: 0 8px 28px rgba(245,158,11,0.12); }

.stat-card--violet .stat-bar { background: linear-gradient(90deg, #8b5cf6, #a78bfa); }
.stat-card--violet { background: linear-gradient(135deg, #f5f3ff 0%, #ffffff 60%); }
.stat-card--violet:hover { border-color: #c4b5fd; box-shadow: 0 8px 28px rgba(139,92,246,0.12); }

.stat-card--rose .stat-bar { background: linear-gradient(90deg, #f43f5e, #fb7185); }
.stat-card--rose { background: linear-gradient(135deg, #fff1f2 0%, #ffffff 60%); }
.stat-card--rose:hover { border-color: #fda4af; box-shadow: 0 8px 28px rgba(244,63,94,0.12); }

.stat-card--cyan .stat-bar { background: linear-gradient(90deg, #06b6d4, #22d3ee); }
.stat-card--cyan { background: linear-gradient(135deg, #ecfeff 0%, #ffffff 60%); }
.stat-card--cyan:hover { border-color: #67e8f9; box-shadow: 0 8px 28px rgba(6,182,212,0.12); }

.stat-card--orange .stat-bar { background: linear-gradient(90deg, #f97316, #fb923c); }
.stat-card--orange { background: linear-gradient(135deg, #fff7ed 0%, #ffffff 60%); }
.stat-card--orange:hover { border-color: #fdba74; box-shadow: 0 8px 28px rgba(249,115,22,0.12); }

.stat-card--teal .stat-bar { background: linear-gradient(90deg, #14b8a6, #2dd4bf); }
.stat-card--teal { background: linear-gradient(135deg, #f0fdfa 0%, #ffffff 60%); }
.stat-card--teal:hover { border-color: #5eead4; box-shadow: 0 8px 28px rgba(20,184,166,0.12); }
</style>
