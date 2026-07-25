<template>
  <div class="modal-overlay" :class="{ open: visible }" @click.self="$emit('close')">
    <div class="modal-dialog">
      <div class="modal-header">
        <h3>Models by Task — Detailed View</h3>
        <button class="modal-close" @click="$emit('close')">✕</button>
      </div>
      <div class="modal-tabs">
        <button v-for="tab in tabs" :key="tab.key"
                class="modal-tab" :class="{ active: activeTab === tab.key }"
                @click="activeTab = tab.key">
          {{ tab.label }}
        </button>
      </div>
      <div class="modal-body">
        <div v-for="tab in tabs" :key="tab.key"
             class="modal-chart-panel" :class="{ active: activeTab === tab.key }">
          <div class="panel-header">
            <div class="panel-title-area">
              <div class="panel-title">{{ tab.title }}</div>
              <div class="panel-desc">{{ tab.desc }}</div>
            </div>
            <div class="range-tabs">
              <button type="button" v-for="r in ranges" :key="r"
                      class="range-tab" :class="{ active: activeRange === r }"
                      @click="switchRange(r)">
                {{ r }}
              </button>
            </div>
          </div>
          <div v-show="loading" class="panel-loading">Loading…</div>
          <div v-show="!loading && error" class="panel-error">
            Failed to load data
            <button class="retry-btn" @click="loadData">Retry</button>
          </div>
          <div v-show="!loading && !error">
            <div class="task-legend" v-if="seriesMap[tab.key]?.series?.length">
              <span v-for="(s, i) in seriesMap[tab.key].series" :key="s.name"
                    class="task-legend-item" :class="{ dimmed: s.name && hidden[tab.key]?.[s.name] }"
                    @click="toggleSeries(tab.key, s.name)">
                <span class="task-legend-dot" :style="{ background: TASK_COLORS[i % TASK_COLORS.length] }"></span>
                {{ s.name }}
              </span>
            </div>
            <div :ref="el => chartRefs[tab.key] = el" class="chart-canvas"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { init, graphic } from '../lib/echarts'
import { getModelsIncrementalTrend } from '../api/stats'

const props = defineProps({ visible: Boolean })
defineEmits(['close'])

const TASK_COLORS = ['#cc785c', '#5db8a6', '#e8a55a', '#7a6f64', '#5db872', '#c64545', '#252320', '#8e8b82']
const TOP_TASKS = ['text-generation', 'text-classification', 'token-classification', 'translation',
  'image-classification', 'question-answering', 'fill-mask', 'sentence-similarity']

const tabs = [
  { key: 'downloads', label: 'New Downloads', title: 'New Downloads by Task', desc: 'Daily incremental downloads, broken down by pipeline task' },
  { key: 'likes', label: 'New Likes', title: 'New Likes by Task', desc: 'Daily incremental likes, broken down by pipeline task' },
  { key: 'models', label: 'New Models', title: 'New Models by Task', desc: 'Daily new model creations, broken down by pipeline task' },
]
const ranges = ['Daily', 'Weekly', 'Monthly']

const activeTab = ref('downloads')
const activeRange = ref('Weekly')
const loading = ref(false)
const error = ref(null)
const rawData = ref([])
const chartRefs = reactive({ downloads: null, likes: null, models: null })
const chartInstances = {}
const hidden = reactive({ downloads: {}, likes: {}, models: {} })
const seriesMap = reactive({ downloads: { series: [] }, likes: { series: [] }, models: { series: [] } })

function rangeToParam(r) {
  return { 'Daily': 'daily', 'Weekly': 'weekly', 'Monthly': 'monthly' }[r] || 'weekly'
}

function fillDateGaps(dates, range) {
  if (dates.length < 2) return dates
  const step = { 'Daily': 1, 'Weekly': 7, 'Monthly': 0 }[range] || 7
  const filled = []
  for (let i = 0; i < dates.length; i++) {
    filled.push(dates[i])
    if (i === dates.length - 1) break
    const curr = new Date(dates[i] + 'T00:00:00')
    const next = new Date(dates[i + 1] + 'T00:00:00')
    if (step > 0) {
      const d = new Date(curr)
      d.setDate(d.getDate() + step)
      while (d < next) {
        filled.push(d.toISOString().slice(0, 10))
        d.setDate(d.getDate() + step)
      }
    } else {
      const d = new Date(curr)
      d.setMonth(d.getMonth() + 1)
      while (d < next) {
        filled.push(d.toISOString().slice(0, 10))
        d.setMonth(d.getMonth() + 1)
      }
    }
  }
  return filled
}

async function loadData() {
  loading.value = true
  error.value = null
  try {
    rawData.value = await getModelsIncrementalTrend({ granularity: rangeToParam(activeRange.value) })
    processData()
  } catch (e) {
    error.value = e
  } finally {
    loading.value = false
    await nextTick()
    renderAll()
  }
}

function processData() {
  const data = rawData.value
  if (!data || !data.length) {
    seriesMap.downloads = { series: [], dates: [] }
    seriesMap.likes = { series: [], dates: [] }
    seriesMap.models = { series: [], dates: [] }
    return
  }

  // Extract unique sorted dates, then fill gaps so missing periods show as chart breaks
  const rawDates = [...new Set(data.map(d => d.date))].sort()
  const allDates = fillDateGaps(rawDates, activeRange.value)

  // Group by tag
  const tagMap = {}
  for (const d of data) {
    if (!tagMap[d.tag]) tagMap[d.tag] = { downloads: {}, likes: {}, models: {} }
    tagMap[d.tag].downloads[d.date] = d.downloads_delta ?? null
    tagMap[d.tag].likes[d.date] = d.likes_delta ?? null
    tagMap[d.tag].models[d.date] = d.models_delta || 0
  }

  // Sort tags by total volume (descending)
  const sortedTags = Object.entries(tagMap)
    .map(([tag, v]) => ({ tag, total: Object.values(v.downloads).reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8)
    .map(t => t.tag)

  function buildSeries(key) {
    return sortedTags.map((tag, i) => {
      const color = TASK_COLORS[i % TASK_COLORS.length]
      return {
        name: tag,
        type: 'line',
        data: allDates.map(d => tagMap[tag]?.[key]?.[d] ?? null),
        smooth: 0.3,
        showSymbol: false,
        lineStyle: { width: hidden[key]?.[tag] ? 0 : 2.5, color },
        itemStyle: { color },
        emphasis: { lineStyle: { width: 3.5 } },
        silent: !!hidden[key]?.[tag],
        areaStyle: hidden[key]?.[tag] ? { color: 'transparent' } : {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: hexToRgba(color, 0.08) },
            { offset: 1, color: hexToRgba(color, 0.005) },
          ]),
        },
      }
    })
  }

  seriesMap.downloads = { series: buildSeries('downloads'), dates: allDates }
  seriesMap.likes = { series: buildSeries('likes'), dates: allDates }
  seriesMap.models = { series: buildSeries('models'), dates: allDates }
}

function hexToRgba(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${a})`
}

function renderChart(key) {
  const el = chartRefs[key]
  if (!el) return
  if (!chartInstances[key]) {
    chartInstances[key] = init(el)
  }
  const chart = chartInstances[key]
  const data = seriesMap[key]

  chart.setOption({
    grid: { left: 55, right: 20, top: 8, bottom: 28 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#fff', borderColor: '#e5e7eb', borderWidth: 1,
      padding: [12, 16],
      textStyle: { color: '#111827', fontSize: 12 },
      extraCssText: 'box-shadow:0 4px 12px rgba(0,0,0,0.1);border-radius:10px;',
    },
    xAxis: {
      type: 'category', data: data.dates || [], boundaryGap: false,
      axisLabel: { color: '#8e8b82', fontSize: 11 },
      axisLine: { lineStyle: { color: '#e5e7eb' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value', scale: true,
      axisLabel: {
        color: '#8e8b82', fontSize: 11,
        formatter: v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'K' : v,
      },
      splitLine: { lineStyle: { color: '#f3f4f6', type: 'dashed' } },
      axisLine: { show: false }, axisTick: { show: false },
    },
    series: data.series || [],
  }, true)
  chart.resize()
}

function renderAll() {
  nextTick(() => {
    for (const key of ['downloads', 'likes', 'models']) {
      renderChart(key)
    }
  })
}

function switchRange(r) {
  activeRange.value = r
  loadData()
}

function toggleSeries(tabKey, name) {
  if (!hidden[tabKey]) hidden[tabKey] = {}
  hidden[tabKey][name] = !hidden[tabKey][name]
  processData()
  renderAll()
}

watch(() => activeTab.value, () => {
  nextTick(() => {
    const key = activeTab.value
    const chart = chartInstances[key]
    if (chart) chart.resize()
  })
})

const ro = new ResizeObserver(() => {
  for (const key of Object.keys(chartInstances)) {
    chartInstances[key]?.resize()
  }
})

function initCharts() {
  for (const key of ['downloads', 'likes', 'models']) {
    const el = chartRefs[key]
    if (el) ro.observe(el)
  }
}

defineExpose({ loadData })

onMounted(() => {
  loadData()
  nextTick(initCharts)
})

onBeforeUnmount(() => {
  ro.disconnect()
  for (const key of Object.keys(chartInstances)) {
    chartInstances[key]?.dispose()
    delete chartInstances[key]
  }
})
</script>

<style scoped>
.modal-overlay {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(2px);
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.modal-overlay.open { display: flex; }
.modal-dialog {
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.2);
  width: 100%;
  max-width: 1200px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  animation: modalIn 0.2s cubic-bezier(0.4,0,0.2,1);
}
@keyframes modalIn {
  from { opacity: 0; transform: translateY(16px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #f3f4f6;
  flex-shrink: 0;
}
.modal-header h3 { font-size: 18px; font-weight: 700; color: #111827; margin: 0; }
.modal-close {
  width: 36px; height: 36px;
  border: none;
  background: #f8f9fb;
  border-radius: 10px;
  cursor: pointer;
  font-size: 18px;
  color: #3d3d3a;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}
.modal-close:hover { background: #f1f3f6; color: #111827; }
.modal-tabs {
  display: flex;
  padding: 0 24px;
  border-bottom: 1px solid #f3f4f6;
  flex-shrink: 0;
}
.modal-tab {
  padding: 12px 20px;
  border: none;
  background: none;
  font-size: 13px;
  font-weight: 600;
  color: #6c6a64;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.15s;
  white-space: nowrap;
}
.modal-tab:hover { color: #3d3d3a; }
.modal-tab.active { color: #cc785c; border-bottom-color: #cc785c; }
.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}
.modal-chart-panel { display: none; }
.modal-chart-panel.active { display: block; }
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.panel-title-area { flex: 1; }
.panel-title { font-size: 16px; font-weight: 700; color: #111827; margin-bottom: 4px; }
.panel-desc { font-size: 12px; color: #6c6a64; }
.range-tabs {
  display: flex;
  gap: 4px;
  background: #f1f3f6;
  border-radius: 10px;
  padding: 2px;
  flex-shrink: 0;
}
.range-tab {
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  background: transparent;
  color: #3d3d3a;
  transition: all 0.15s;
}
.range-tab.active {
  background: #fff;
  color: #111827;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}
.task-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}
.task-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid #e5e7eb;
  background: #fff;
  color: #3d3d3a;
  transition: all 0.15s;
  user-select: none;
}
.task-legend-item:hover { border-color: #d1d5db; background: #f8f9fb; }
.task-legend-item.dimmed { opacity: 0.35; }
.task-legend-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.chart-canvas { width: 100%; height: 360px; }
.panel-loading, .panel-error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #6c6a64;
  font-size: 14px;
  gap: 12px;
}
.panel-error { color: #ef4444; flex-direction: column; }
.retry-btn {
  padding: 6px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fff;
  color: #111827;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.retry-btn:hover { background: #f8f9fb; }
</style>
