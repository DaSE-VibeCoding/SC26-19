<template>
  <div class="card bubble-chart">
    <div class="bc-header">
      <div>
        <h3 class="bc-title">{{ title }}</h3>
        <p v-if="subtitle" class="bc-subtitle">{{ subtitle }}</p>
      </div>
      <div class="bc-axis-labels">
        <span>{{ t('Low Openness', '低开放性') }} (O1)</span>
        <span>{{ t('High Openness', '高开放性') }} (O2-O3)</span>
      </div>
    </div>
    <div class="bc-body">
      <div class="bc-y-labels">
        <span>{{ t('High Completeness', '高完整性') }}<br>(L3-L5)</span>
        <span>{{ t('Low Completeness', '低完整性') }}<br>(L1-L2)</span>
      </div>
      <div class="bc-chart-area">
        <div ref="chartEl" class="bc-canvas"></div>
      </div>
    </div>
    <div class="bc-legend">
      <span v-for="item in legendItems" :key="item.key" class="bc-legend-item">
        <span class="bc-dot" :style="{ background: item.color }"></span>
        {{ item.label }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { init } from '../lib/echarts'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatNumber } from '../composables/useFormatNumber'
import { useLocale } from '../composables/useLocale'

const REGION_COLORS = {
  China: 'rgba(205,100,100,0.65)',
  US: 'rgba(100,120,200,0.65)',
  Europe: 'rgba(100,180,120,0.65)',
  Other: 'rgba(160,160,170,0.55)',
}
const REGION_BORDER = {
  China: '#c06060',
  US: '#6070b8',
  Europe: '#60a070',
  Other: '#a0a0a8',
}
const { locale, t } = useLocale()
const legendItems = computed(() => [
  { key: 'China', label: t('China', '中国'), color: '#c06060' },
  { key: 'US', label: t('United States', '美国'), color: '#6070b8' },
  { key: 'Europe', label: t('Europe', '欧洲'), color: '#60a070' },
  { key: 'Other', label: t('Other Regions', '其他区域'), color: '#a0a0a8' },
])

const props = defineProps({
  title: { type: String, default: '四象限气泡图' },
  subtitle: { type: String, default: '' },
  data: { type: Array, default: () => [] },
  mode: { type: String, default: 'strict' },
  metricKey: { type: String, default: 'likes' },
  highlightId: { type: String, default: '' },
  height: { type: Number, default: 600 },
  topN: { type: Number, default: 20 },
})

const chartEl = ref(null)
let chart = null

function compNum(d) {
  return props.mode === 'strict' ? d.strict_completeness_num : d.lenient_completeness_num
}
function compLabel(d) {
  return props.mode === 'strict' ? d.strict_completeness_level : d.lenient_completeness_level
}
function gradeLabel(d) {
  return props.mode === 'strict' ? d.strict_final_grade : d.lenient_final_grade
}
function quadrant(d) {
  return props.mode === 'strict' ? d.strict_quadrant : d.lenient_quadrant
}
function metricValue(d) {
  return props.metricKey === 'downloads'
    ? Number(d.downloads_all_time || d.downloads || 0)
    : Number(d.likes || 0)
}

const X_DIV = 2.1
const Y_DIV = 2.5
const X_MIN = 0.35
const X_MAX = 4.65
const Y_MIN = 0.45
const Y_MAX = 5.05

const rngCache = {}
function stableRand(id, axis) {
  const key = `${id || 'unknown'}-${axis}`
  if (!(key in rngCache)) rngCache[key] = Math.random()
  return rngCache[key]
}

function render() {
  if (!chart) return
  if (!props.data.length) {
    chart.clear()
    return
  }

  const qCounts = {}
  props.data.forEach((d) => {
    const q = quadrant(d)
    qCounts[q] = (qCounts[q] || 0) + 1
  })

  const topIds = new Set(
    [...props.data]
      .sort((a, b) => metricValue(b) - metricValue(a))
      .slice(0, props.topN)
      .map((d) => d.model_id)
  )

  const series = Object.entries(REGION_COLORS).map(([region, color]) => {
    const pts = props.data
      .filter((d) => d.region_compare_group === region)
      .map((d) => {
        const value = Math.max(metricValue(d), 1)
        const cn = compNum(d)
        const isRight = Number(d.openness_num || 0) >= 2
        const isTop = Number(cn || 0) >= 3
        const pad = 0.15
        const xLo = isRight ? X_DIV + pad : X_MIN
        const xHi = isRight ? X_MAX : X_DIV - pad
        const yLo = isTop ? Y_DIV + pad : Y_MIN
        const yHi = isTop ? Y_MAX : Y_DIV - pad
        const bx = xLo + stableRand(d.model_id, 'x') * (xHi - xLo)
        const by = yLo + stableRand(d.model_id, 'y') * (yHi - yLo)
        const highlighted = props.highlightId && props.highlightId === d.model_id
        return {
          value: [bx, by, Math.max(7, Math.log10(value) * 4.5) + (highlighted ? 8 : 0)],
          raw: d,
          highlighted,
          showLabel: highlighted || topIds.has(d.model_id),
        }
      })
    return {
      name: region,
      type: 'scatter',
      data: pts,
      symbolSize: (val) => val[2],
      itemStyle: {
        color,
        borderColor: REGION_BORDER[region],
        borderWidth: 1,
      },
      label: {
        show: true,
        formatter: (p) => {
          if (!p.data.showLabel) return ''
          const name = p.data.raw.display_name || ''
          return name.slice(0, 20) + (name.length > 20 ? '...' : '')
        },
        fontSize: 10,
        color: '#555',
        position: 'right',
        distance: 4,
        overflow: 'truncate',
        ellipsis: '...',
        width: 120,
      },
      emphasis: {
        label: { show: true, formatter: (p) => p.data.raw.display_name, fontWeight: 'bold' },
        itemStyle: { borderWidth: 2 },
      },
    }
  })

  const qLabels = [
    { q: t('Low Openness × High Completeness', '低开放 × 高完整性'), x: 1.2, y: 5, cnt: qCounts['高完整-低开放'] || 0 },
    { q: t('High Openness × High Completeness', '高开放 × 高完整性'), x: 3.5, y: 5, cnt: qCounts['高完整-高开放'] || 0 },
    { q: t('Low Openness × Low Completeness', '低开放 × 低完整性'), x: 1.2, y: 2.55, cnt: qCounts['低完整-低开放'] || 0 },
    { q: t('High Openness × Low Completeness', '高开放 × 低完整性'), x: 3.5, y: 2.55, cnt: qCounts['低完整-高开放'] || 0 },
  ]

  series[0].markPoint = {
    silent: true,
    symbol: 'none',
    data: qLabels.map((q) => ({
      coord: [q.x, q.y],
      label: {
        show: true,
        formatter: `${q.q} | ${q.cnt} ${t('models', '个')}`,
        fontSize: 12,
        fontWeight: 700,
        color: '#6b7280',
      },
    })),
  }

  series[0].markLine = {
    silent: true,
    symbol: 'none',
    lineStyle: { color: '#d1d5db', width: 1, type: 'solid' },
    data: [
      [{ xAxis: X_DIV, yAxis: 0.3 }, { xAxis: X_DIV, yAxis: 5.2 }],
      [{ xAxis: 0.2, yAxis: Y_DIV }, { xAxis: 4.8, yAxis: Y_DIV }],
    ],
    label: { show: false },
  }

  chart.setOption({
    grid: { left: 10, right: 20, top: 30, bottom: 16, containLabel: false },
    xAxis: {
      min: 0.2,
      max: 4.8,
      axisLabel: { show: false },
      axisTick: { show: false },
      axisLine: { show: false },
      splitLine: { show: false },
    },
    yAxis: {
      min: 0.3,
      max: 5.2,
      axisLabel: { show: false },
      axisTick: { show: false },
      axisLine: { show: false },
      splitLine: { show: false },
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: '#fff',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: { color: '#111827', fontSize: 12 },
      extraCssText: 'box-shadow:0 4px 12px rgba(0,0,0,0.1);border-radius:10px;max-width:320px;',
      formatter: (p) => {
        const d = p.data.raw
        if (!d) return ''
        return `<b>${d.display_name}</b><br>` +
          `${d.story_org || t('Unknown org', '未知机构')} · ${d.country || t('Unknown', '未知')}<br>` +
          `${t('Task', '任务')}: ${d.task_category || '-'}<br>` +
          `${t('Grade', '等级')}: ${gradeLabel(d) || '-'} · ${t('Openness', '开放性')}: ${d.openness_level || '-'} · ${t('Completeness', '完整性')}: ${compLabel(d) || '-'}<br>` +
          `${t('Likes', '点赞数')}: ${formatNumber(d.likes)} · ${t('Downloads', '下载量')}: ${formatNumber(d.downloads_all_time)}`
      },
    },
    legend: { show: false },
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
  if (chart) {
    chart.dispose()
    chart = null
  }
})
watch(() => [props.data, props.mode, props.metricKey, props.highlightId, locale.value], () => render(), { deep: true })
</script>

<style scoped>
.bubble-chart {
  padding: 24px;
}
.bc-header {
  display: grid;
  grid-template-columns: minmax(220px, 0.36fr) minmax(0, 1fr);
  align-items: end;
  gap: 24px;
  margin-bottom: 12px;
}
.bc-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: var(--text);
}
.bc-subtitle {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--text-tertiary);
}
.bc-axis-labels {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding-left: 50px;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-secondary);
  text-align: center;
}
.bc-body {
  display: flex;
}
.bc-y-labels {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  width: 50px;
  flex-shrink: 0;
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  color: var(--text-secondary);
  line-height: 1.3;
}
.bc-chart-area {
  flex: 1;
  min-width: 0;
}
.bc-canvas {
  height: v-bind(height + 'px');
}
.bc-legend {
  display: flex;
  gap: 24px;
  justify-content: center;
  margin-top: 16px;
  flex-wrap: wrap;
}
.bc-legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--text-secondary);
}
.bc-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

@media (max-width: 720px) {
  .bc-header {
    grid-template-columns: 1fr;
  }
}
</style>
