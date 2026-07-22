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
  height: { type: Number, default: 420 },
})

const chartEl = ref(null)
let chart = null

const GREEN = '#10b981'
const RED = '#ef4444'
const BLUE = '#3b82f6'

function render() {
  if (!chart || !props.data.length) return

  const names = props.data.map(d => d.name)
  const bases = props.data.map(d => d.start)
  const deltas = props.data.map(d => d.end - d.start)

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: '#fff',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: { color: '#111827', fontSize: 12 },
      extraCssText: 'box-shadow:0 4px 12px rgba(0,0,0,0.1);border-radius:10px;',
      formatter: (params) => {
        const d = props.data[params[0].dataIndex]
        if (!d) return ''
        const sign = d.delta >= 0 ? '+' : ''
        return `<b>${d.name}</b><br/>Delta: ${sign}${d.delta.toLocaleString()}<br/>From: ${d.start.toLocaleString()} → ${d.end.toLocaleString()}`
      },
    },
    grid: { left: '4%', right: '6%', top: 24, bottom: 60 },
    xAxis: {
      type: 'category',
      data: names,
      axisLine: { lineStyle: { color: '#e5e7eb' } },
      axisTick: { show: false },
      axisLabel: {
        color: '#6b7280',
        fontSize: 10,
        fontWeight: 500,
        rotate: 35,
        interval: 0,
      },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#f3f4f6' } },
      axisLabel: {
        color: '#9ca3af',
        fontSize: 11,
        formatter: (v) => {
          if (Math.abs(v) >= 1e9) return (v / 1e9).toFixed(1) + 'B'
          if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1) + 'M'
          if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1) + 'K'
          return v
        },
      },
    },
    series: [
      {
        name: 'Base',
        type: 'bar',
        stack: 'waterfall',
        data: bases,
        itemStyle: { color: 'transparent', borderColor: 'transparent' },
        emphasis: { itemStyle: { color: 'transparent' } },
        tooltip: { show: false },
      },
      {
        name: 'Delta',
        type: 'bar',
        stack: 'waterfall',
        data: deltas,
        itemStyle: {
          color: (p) => {
            const d = props.data[p.dataIndex]
            if (d && d.name === 'Total') return BLUE
            return d && d.delta >= 0 ? GREEN : RED
          },
          borderRadius: [4, 4, 0, 0],
        },
        label: {
          show: true,
          position: 'top',
          color: '#6b7280',
          fontSize: 10,
          fontWeight: 600,
          formatter: (p) => {
            const v = deltas[p.dataIndex]
            if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1) + 'M'
            if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1) + 'K'
            return v
          },
        },
      },
    ],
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
