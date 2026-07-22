<template>
  <div class="card trend-card">
    <div class="trend-header">
      <div>
        <div class="section-title" style="margin-bottom:2px">{{ title }}</div>
        <div class="section-desc" v-if="subtitle">{{ subtitle }}</div>
      </div>
      <div class="trend-controls">
        <input type="date" v-model="start" class="input" style="width:130px" />
        <span class="text-tertiary" style="font-size:12px">to</span>
        <input type="date" v-model="end" class="input" style="width:130px" />
        <button class="btn btn-sm" @click="$emit('change', { start, end })">Apply</button>
      </div>
    </div>
    <div ref="el" class="trend-chart"></div>
  </div>
</template>

<script setup>
import { init, graphic } from '../lib/echarts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { locale } from '../composables/useLocale'
import { translateLocaleText } from '../composables/useDomLocale'

const COLORS = ['#cc785c', '#5db8a6', '#e8a55a', '#7a6f64', '#5db872', '#c64545']

const hexToRgba = (hex, a) => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${a})`
}

const props = defineProps({
  title: { type: String, default: 'Trend' },
  subtitle: { type: String, default: '' },
  data: { type: Array, default: () => [] },
  xKey: { type: String, default: 't' },
  yKey: { type: String, default: 'count' },
  yKeys: { type: Array, default: () => [] },
  seriesNames: { type: Array, default: () => [] },
})

defineEmits(['change'])

const el = ref(null)
let chart
const start = ref('')
const end = ref('')

const render = () => {
  if (!chart || !props.data.length) return
  const xs = props.data.map(d => d[props.xKey])
  const isMulti = props.yKeys.length > 0
  const keys = isMulti ? props.yKeys : [props.yKey]
  const names = (isMulti ? props.seriesNames : [props.title]).map(name => translateLocaleText(name) || name)

  const series = keys.map((key, i) => {
    const color = COLORS[i % COLORS.length]
    return {
      name: names[i] || key,
      type: 'line',
      data: props.data.map(d => d[key]),
      smooth: 0.3,
      showSymbol: false,
      symbolSize: 5,
      lineStyle: { width: 2.5, color },
      itemStyle: { color },
      areaStyle: isMulti ? undefined : {
        color: new graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: hexToRgba(color, 0.15) },
          { offset: 1, color: hexToRgba(color, 0.01) },
        ]),
      },
      emphasis: { focus: 'series' },
    }
  })

  chart.setOption({
    grid: { left: 52, right: 20, top: isMulti ? 44 : 16, bottom: 36 },
    xAxis: {
      type: 'category',
      data: xs,
      boundaryGap: false,
      axisLabel: {
        color: '#8e8b82',
        fontSize: 11,
        formatter: v => {
          if (!v) return v
          const p = v.split('-')
          return p.length >= 3 ? `${p[1]}/${p[2]}` : v
        },
      },
      axisLine: { lineStyle: { color: '#e6dfd8' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        color: '#8e8b82',
        fontSize: 11,
        formatter: v => {
          if (v >= 1e6) return (v / 1e6).toFixed(0) + 'M'
          if (v >= 1e3) return (v / 1e3).toFixed(0) + 'K'
          return v
        },
      },
      splitLine: { lineStyle: { color: '#ebe6df', type: 'dashed' } },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    legend: isMulti ? {
      data: names,
      top: 4, right: 0,
      textStyle: { color: '#6c6a64', fontSize: 12, fontWeight: 500 },
      itemWidth: 20, itemHeight: 3,
      itemGap: 16,
    } : undefined,
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#fffdf8',
      borderColor: '#e6dfd8',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: { color: '#141413', fontSize: 12 },
      extraCssText: 'box-shadow: 0 12px 32px rgba(20,20,19,0.12); border-radius: 12px;',
      axisPointer: { type: 'line', lineStyle: { color: '#d8cec4', type: 'dashed' } },
      formatter: params => {
        if (!Array.isArray(params)) return ''
        let html = `<div style="font-weight:600;color:#6c6a64;margin-bottom:8px;font-size:12px">${params[0].axisValue}</div>`
        params.forEach(p => {
          const val = typeof p.value === 'number' ? p.value.toLocaleString() : p.value
          html += `<div style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13px">
            <span style="width:10px;height:10px;border-radius:50%;background:${p.color};flex-shrink:0"></span>
            <span style="flex:1;color:#3d3d3a">${p.seriesName}</span>
            <span style="font-weight:700;font-variant-numeric:tabular-nums;color:#141413">${val}</span>
          </div>`
        })
        return html
      },
    },
    series,
  }, true)
}

const ro = new ResizeObserver(() => chart?.resize())

onMounted(() => {
  chart = init(el.value)
  render()
  ro.observe(el.value)
})
onBeforeUnmount(() => {
  ro.disconnect()
  if (chart) { chart.dispose(); chart = null }
})
watch(() => props.data, () => render(), { deep: true })
watch(locale, () => render())
</script>

<style scoped>
.trend-card { padding: 24px; }
.trend-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.trend-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}
.trend-chart { height: 360px; }
</style>
