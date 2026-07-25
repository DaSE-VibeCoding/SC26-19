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
  data: { type: Object, default: () => ({ nodes: [], links: [] }) },
  height: { type: Number, default: 520 },
})

const chartEl = ref(null)
let chart = null

const PALETTE = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#ef4444', '#6366f1', '#84cc16', '#f97316', '#14b8a6', '#a855f7']

function render() {
  if (!chart) return
  const { nodes, links } = props.data
  if (!nodes || !nodes.length) return

  chart.setOption({
    color: PALETTE,
    tooltip: {
      trigger: 'item',
      triggerOn: 'mousemove',
      backgroundColor: '#fff',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: { color: '#111827', fontSize: 12 },
      extraCssText: 'box-shadow:0 4px 12px rgba(0,0,0,0.1);border-radius:10px;',
      formatter: (p) => {
        if (p.dataType === 'edge') {
          return `<b>${p.data.source}</b> → <b>${p.data.target}</b><br/>${p.data.value?.toLocaleString() || 0} models`
        }
        return `<b>${p.name}</b><br/>Flow: ${p.value?.toLocaleString() || ''}`
      },
    },
    series: [{
      type: 'sankey',
      layout: 'none',
      emphasis: { focus: 'adjacency' },
      nodeAlign: 'left',
      lineStyle: {
        color: 'gradient',
        curveness: 0.5,
        opacity: 0.2,
      },
      label: {
        color: '#4b5563',
        fontSize: 11,
        fontWeight: 500,
        position: 'right',
      },
      itemStyle: {
        borderWidth: 1,
        borderColor: '#ddd',
      },
      data: nodes,
      links: links,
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
