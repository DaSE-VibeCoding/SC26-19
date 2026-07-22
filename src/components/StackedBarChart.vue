<template>
  <div class="card stacked-bar-chart">
    <h3 class="section-title">{{ title }}</h3>
    <div ref="chartEl" :style="{ height: height + 'px' }"></div>
  </div>
</template>

<script setup>
import { init } from '../lib/echarts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatNumber } from '../composables/useFormatNumber'

const props = defineProps({
  title: { type: String, default: '' },
  categories: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  height: { type: Number, default: 250 },
  percentage: { type: Boolean, default: false },
})

const chartEl = ref(null)
let chart = null

function render() {
  if (!chart || !props.categories.length || !props.series.length) return

  let seriesData = props.series
  if (props.percentage) {
    const totals = props.categories.map((_, ci) =>
      props.series.reduce((sum, s) => sum + (s.data[ci] || 0), 0)
    )
    seriesData = props.series.map(s => ({
      ...s,
      data: s.data.map((v, ci) => totals[ci] ? (v / totals[ci]) * 100 : 0),
    }))
  }

  chart.setOption({
    grid: { left: 10, right: 20, top: 8, bottom: 40, containLabel: true },
    xAxis: {
      type: 'value',
      max: props.percentage ? 100 : undefined,
      axisLabel: {
        fontSize: 11,
        color: '#8e8b82',
        formatter: props.percentage ? '{value}%' : undefined,
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#ebe6df' } },
    },
    yAxis: {
      type: 'category',
      data: props.categories,
      inverse: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 12, color: '#3d3d3a' },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        let html = `<b>${params[0].axisValue}</b><br/>`
        params.forEach(p => {
          const val = props.percentage ? p.value.toFixed(1) + '%' : formatNumber(p.value)
          html += `<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${p.color};margin-right:6px"></span>${p.seriesName}: ${val}<br/>`
        })
        return html
      },
    },
    legend: {
      bottom: 0,
      itemWidth: 12,
      itemHeight: 12,
      textStyle: { fontSize: 12, color: '#6c6a64' },
    },
    series: seriesData.map(s => ({
      name: s.name,
      type: 'bar',
      stack: 'total',
      data: s.data,
      itemStyle: { color: s.color },
      barMaxWidth: 28,
    })),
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
watch(() => [props.categories, props.series, props.percentage], () => render(), { deep: true })
</script>

<style scoped>
.stacked-bar-chart { padding: 24px; }
</style>
