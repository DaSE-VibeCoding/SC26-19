<template>
  <div class="card trend-card">
    <div class="chart-top">
      <div>
        <h3 class="chart-title">{{ title }}</h3>
        <p class="chart-sub" v-if="subtitle">{{ subtitle }}</p>
      </div>
      <div class="chart-top-right">
        <slot name="filters" />
        <div v-if="tabs.length" class="chart-tabs">
          <button
            v-for="tab in tabs" :key="tab"
            class="chart-tab" :class="{ active: activeTab === tab }"
            @click="activeTab = tab; $emit('tabChange', tab)"
          >
            {{ TAB_LABELS[tab] || tab }}
          </button>
        </div>
      </div>
    </div>
    <div ref="chartEl" class="chart-canvas"></div>
  </div>
</template>

<script setup>
import { init, graphic } from '../lib/echarts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { locale } from '../composables/useLocale'
import { translateLocaleText } from '../composables/useDomLocale'

const COLORS = ['#D97757', '#E8B49F', '#C9B8AE', '#B0A69C', '#8A8178']

const props = defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  tabs: { type: Array, default: () => [] },
  data: { type: Array, default: () => [] },
  xKey: { type: String, default: 't' },
  yKeys: { type: Array, default: () => [] },
  seriesNames: { type: Array, default: () => [] },
  seriesColors: { type: Array, default: () => [] },
  lineWidths: { type: Array, default: () => [] },
  height: { type: Number, default: 320 },
  activeRange: { type: String, default: '' },
  dualAxis: { type: Boolean, default: false },
  inverseRightAxis: { type: Boolean, default: false },
  info: { type: String, default: '' },
  showLegend: { type: Boolean, default: false },
  annotations: { type: Array, default: () => [] },
})

defineEmits(['tabChange'])

const chartEl = ref(null)
const TAB_LABELS = { '7d': '7D', '30d': '30D', '90d': '90D', '1y': '1Y', '2y': '2Y', '3y': '3Y', 'all': 'All' }
const activeTab = ref(props.activeRange || (props.tabs.includes('30d') ? '30d' : props.tabs[0] || ''))
let chart = null

watch(() => props.activeRange, (r) => { if (r) activeTab.value = r })

function rgba(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${a})`
}

function fmtNum(v) {
  if (v == null) return ''
  if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1) + 'M'
  if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1) + 'k'
  return String(Math.round(v))
}

function fmtDate(dateStr) {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  const m = d.toLocaleString('en', { month: 'short' })
  const y = d.getFullYear()
  return `${m} ${y}`
}

function render() {
  if (!chart || !props.data.length) return
  const compact = props.height <= 140
  const xs = props.data.map(d => d[props.xKey])
  const n = xs.length
  const labelInterval = Math.max(1, Math.floor(n / (compact ? 5 : 7)))

  const series = props.yKeys.map((key, i) => {
    const color = props.seriesColors[i] || COLORS[i % COLORS.length]
    const lw = props.lineWidths[i] || (i === 0 ? 2.5 : 1.5)
    const markPoints = props.annotations
      .filter(point => point.seriesIndex === i || point.seriesKey === key)
      .map(point => ({
        name: point.name || '',
        coord: [point.x, point.y],
        value: point.y,
        symbol: 'circle',
        symbolSize: point.symbolSize || 7,
        itemStyle: {
          color: point.color || color,
          borderColor: '#fffdf8',
          borderWidth: 2,
          shadowBlur: 4,
          shadowColor: rgba(point.color || color, 0.24),
        },
        label: {
          show: true,
          formatter: point.label || point.name || '',
          position: point.position || 'right',
          distance: point.distance || 8,
          color: point.labelColor || '#3d3d3a',
          fontSize: point.fontSize || 10,
          fontWeight: point.fontWeight || 600,
          lineHeight: point.lineHeight || 14,
        },
      }))
    return {
      name: translateLocaleText(props.seriesNames[i] || key) || props.seriesNames[i] || key,
      type: 'line',
      data: props.data.map(d => d[key]),
      smooth: 0.4,
      symbol: 'none',
      lineStyle: { width: lw, color, cap: 'round', join: 'round' },
      itemStyle: { color },
      yAxisIndex: props.dualAxis && i > 0 ? 1 : 0,
      areaStyle: i === 0 ? {
        color: new graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: rgba(color, 0.10) },
          { offset: 1, color: rgba(color, 0.0) },
        ]),
        origin: props.dualAxis && i > 0 && props.inverseRightAxis ? 'end' : 'auto',
      } : undefined,
      emphasis: {
        focus: 'series',
        lineStyle: { width: lw + 0.5 },
      },
      labelLayout: { hideOverlap: true, moveOverlap: 'shiftY' },
      markPoint: markPoints.length
        ? {
            symbolKeepAspect: true,
            data: markPoints,
            animation: false,
          }
        : undefined,
    }
  })

  const yBase = {
    type: 'value',
    scale: true,
    axisLabel: { color: '#8A8178', fontSize: 11, fontWeight: 500, formatter: fmtNum },
    splitLine: { lineStyle: { color: '#EEEAE3', width: 0.6 } },
    axisLine: { show: false },
    axisTick: { show: false },
    nameTextStyle: { color: '#8A8178', fontSize: 11 },
  }

  const yAxisConfig = props.dualAxis
    ? [
        { ...yBase, axisLabel: { ...yBase.axisLabel, color: COLORS[0] } },
        {
          ...yBase,
          scale: true,
          inverse: props.inverseRightAxis,
          axisLabel: { ...yBase.axisLabel, color: COLORS[1] },
          splitLine: { show: false },
        },
      ]
    : yBase

  const localizedNames = props.seriesNames.map(name => translateLocaleText(name) || name)
  const legendExtra = props.showLegend || props.seriesNames.length > 1
    ? {
        legend: {
          data: localizedNames,
          top: 0,
          right: 0,
          textStyle: { color: '#5f5b55', fontSize: 13, fontWeight: 500 },
          itemWidth: 22,
          itemHeight: 3,
          itemGap: 24,
          icon: 'roundRect',
        },
      }
    : {}

  chart.setOption({
    ...legendExtra,
    grid: compact
      ? { left: 44, right: props.dualAxis ? 48 : 26, top: 8, bottom: 20 }
      : { left: 54, right: props.dualAxis ? 56 : 24, top: props.showLegend || props.seriesNames.length > 1 ? 42 : 16, bottom: 34 },
    xAxis: {
      type: 'category',
      data: xs,
      boundaryGap: false,
      axisLabel: {
        color: '#8A8178',
        fontSize: compact ? 10 : 11,
        fontWeight: 500,
        interval: labelInterval - 1,
        showMinLabel: true,
        showMaxLabel: true,
        formatter: fmtDate,
      },
      axisLine: { lineStyle: { color: '#E6DFD8', width: 0.6 } },
      axisTick: { show: false },
    },
    yAxis: compact
      ? { ...yAxisConfig, splitNumber: 3, axisLabel: { ...yBase.axisLabel, fontSize: 10 }, splitLine: { lineStyle: { color: '#EEEAE3', width: 0.5 } } }
      : yAxisConfig,
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,253,248,0.96)',
      borderColor: '#E6DFD8',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: { color: '#2B2926', fontSize: 12, fontWeight: 500 },
      extraCssText: 'box-shadow:0 12px 36px rgba(20,20,19,0.10);border-radius:8px;backdrop-filter:blur(8px);',
      axisPointer: {
        type: 'cross',
        crossStyle: { color: '#8A8178' },
        lineStyle: { color: '#E6DFD8', type: 'dashed', width: 0.8 },
        label: { backgroundColor: '#2B2926', color: '#FAFAF8' },
      },
    },
    series,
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
watch(locale, () => render())
</script>

<style scoped>
.trend-card {
  padding: 26px 32px 28px;
  margin-bottom: 28px;
  background: rgba(255, 253, 248, 0.94);
  border: 1px solid #E6DFD8;
  border-radius: 12px;
  box-shadow: 0 16px 48px rgba(20, 20, 19, 0.06);
}
.chart-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}
.chart-title {
  font-size: 26px;
  font-weight: 800;
  color: #141413;
  margin: 0;
  line-height: 1.18;
  letter-spacing: 0;
}
.chart-sub {
  font-size: 14px;
  color: #8A8178;
  margin: 6px 0 0;
  line-height: 1.4;
}
.chart-top-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.chart-tabs {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}
.chart-tab {
  padding: 5px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid #E6DFD8;
  background: #fff;
  color: #8A8178;
  transition: all 0.15s ease;
}
.chart-tab:hover { border-color: #D97757; color: #D97757; }
.chart-tab.active {
  background: #D97757;
  color: #fff;
  border-color: #D97757;
}
.chart-canvas { height: v-bind(height + 'px'); min-height: 260px; }

@media (max-width: 760px) {
  .trend-card { padding: 22px 18px 24px; }
  .chart-top { flex-direction: column; }
  .chart-top-right {
    width: 100%;
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
