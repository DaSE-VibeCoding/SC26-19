import { computed } from 'vue'
import { locale } from './useLocale'

export function useGrowthTrend(source, options = {}) {
  const xKey = options.xKey || 'date'
  const yKey = options.yKey || 'count'
  const maKey = options.maKey || 'count_ma'

  const dataWithAverage = computed(() => {
    const raw = source.value || []
    if (!raw.length) return []
    const windowSize = options.windowSize?.value || options.windowSize || 30
    return raw.map((d, i) => {
      const start = Math.max(0, i - windowSize + 1)
      let sum = 0
      for (let j = start; j <= i; j++) sum += raw[j][yKey] || 0
      return { ...d, [maKey]: Math.round(sum / (i - start + 1)) }
    })
  })

  const annotations = computed(() => {
    const averageLabel = options.averageLabel || (locale.value === 'zh' ? '30 日均值' : '30-day avg')
    const dailyLabel = options.dailyLabel || (locale.value === 'zh' ? '单日峰值' : 'Daily peak')
    const data = dataWithAverage.value
    if (!data.length) return []

    const peakDaily = data.reduce((peak, item) => ((item[yKey] || 0) > (peak[yKey] || 0) ? item : peak), data[0])
    const peakAverage = data.reduce((peak, item) => ((item[maKey] || 0) > (peak[maKey] || 0) ? item : peak), data[0])
    const peaksSameDate = peakAverage?.[xKey] && peakAverage[xKey] === peakDaily?.[xKey]
    const points = []

    if (peakDaily?.[xKey] && peakDaily[yKey] != null) {
      points.push({
        seriesIndex: 1,
        x: peakDaily[xKey],
        y: peakDaily[yKey],
        color: '#E85D35',
        label: `${formatMonthYear(peakDaily[xKey])}\n${dailyLabel}`,
        position: 'top',
        distance: 10,
        symbolSize: 8,
        symbolOffset: peaksSameDate ? [6, 0] : [0, 0],
        z: 30,
      })
    }

    if (peakAverage?.[xKey] && peakAverage[maKey] != null) {
      points.push({
        seriesIndex: 0,
        x: peakAverage[xKey],
        y: peakAverage[maKey],
        color: '#D97757',
        label: `${formatMonthYear(peakAverage[xKey])}\n${averageLabel}`,
        position: peaksSameDate ? 'bottom' : 'left',
        distance: 10,
        symbolOffset: peaksSameDate ? [-6, 0] : [0, 0],
        z: 28,
      })
    }

    return points
  })

  return { dataWithAverage, annotations }
}

function formatMonthYear(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString(locale.value === 'zh' ? 'zh-CN' : 'en', { month: 'short', year: 'numeric' })
}
