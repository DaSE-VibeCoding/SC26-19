<template>
  <div class="chart-card card">
    <div class="chart-header">
      <h3 class="chart-title">{{ title }}</h3>
      <span v-if="subtitle" class="chart-subtitle">{{ subtitle }}</span>
    </div>
    <div ref="chartEl" class="chart-canvas"></div>
  </div>
</template>

<script setup>
import { init } from '../lib/echarts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  data: { type: Array, default: () => [] },
  height: { type: Number, default: 500 },
})

const chartEl = ref(null)
let chart = null

const PALETTE = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#ef4444', '#6366f1']

function render() {
  if (!chart || !props.data.length) return

  chart.setOption({
    color: PALETTE,
    tooltip: {
      trigger: 'item',
      backgroundColor: '#fff',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: { color: '#111827', fontSize: 12 },
      extraCssText: 'box-shadow:0 4px 12px rgba(0,0,0,0.1);border-radius:10px;',
      formatter: (p) => {
        const path = p.treePathInfo?.map(n => n.name).join(' > ') || p.name
        return `<b>${path}</b><br/>Count: ${p.value?.toLocaleString()}`
      },
    },
    series: [{
      type: 'sunburst',
      data: props.data,
      radius: ['15%', '85%'],
      center: ['50%', '52%'],
      emphasis: {
        focus: 'ancestor',
        itemStyle: { borderWidth: 2 },
      },
      label: {
        rotate: 'radial',
        color: '#4b5563',
        fontSize: 11,
        fontWeight: 500,
      },
      itemStyle: {
        borderWidth: 1,
        borderColor: '#fff',
      },
      levels: [
        {},
        { r0: '15%', r: '48%', label: { rotate: 'tangential', fontSize: 12, fontWeight: 600 } },
        { r0: '50%', r: '85%', label: { fontSize: 10 } },
      ],
    }],
  }, true)
}

const ro = new ResizeObserver(() => chart?.resize())
onMounted(() => {
  chart = init(chartEl.value)
  render()
  ro.observe(chartEl.value)
})
onBeforeUnmount(() => {
  ro.disconnect()
  if (chart) { chart.dispose(); chart = null }
})
watch(() => props.data, () => render(), { deep: true })
</script>

<style scoped>
.chart-card { padding: 24px; }
.chart-header { margin-bottom: 16px; display: flex; align-items: baseline; gap: 12px; }
.chart-title { font-size: 16px; font-weight: 700; color: var(--text); }
.chart-subtitle { font-size: 12px; color: var(--text-tertiary); }
.chart-canvas { width: 100%; height: v-bind(height + 'px'); }
</style>
