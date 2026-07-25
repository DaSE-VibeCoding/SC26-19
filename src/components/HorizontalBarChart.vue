<template>
  <div class="card hbar-chart">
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
  data: { type: Array, default: () => [] },
  height: { type: Number, default: 300 },
  barColor: { type: String, default: '#cc785c' },
  showLabel: { type: Boolean, default: true },
})

const chartEl = ref(null)
let chart = null

function render() {
  if (!chart || !props.data.length) return

  const names = props.data.map(d => d.name)
  const values = props.data.map(d => d.value)
  const colors = props.data.map(d => d.color || props.barColor)

  chart.setOption({
    grid: { left: 10, right: 60, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: 'value', show: false },
    yAxis: {
      type: 'category',
      data: names,
      inverse: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        fontSize: 12,
        color: '#3d3d3a',
        width: 120,
        overflow: 'truncate',
        ellipsis: '…',
      },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const p = params[0]
        return `${p.name}<br/>${formatNumber(p.value)}`
      },
    },
    series: [{
      type: 'bar',
      data: values.map((v, i) => ({
        value: v,
        itemStyle: { color: colors[i] },
      })),
      barMaxWidth: 24,
      itemStyle: {
        borderRadius: [0, 4, 4, 0],
      },
      label: {
        show: props.showLabel,
        position: 'right',
        fontSize: 11,
        color: '#6c6a64',
        formatter: (p) => formatNumber(p.value),
      },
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
.hbar-chart { padding: 24px; }
</style>
