<template>
  <div class="openness-map card">
    <div class="map-header">
      <div>
        <div class="section-title map-title">
          Global Openness Map
          <InfoTip text="Country-level aggregation from the ClickHouse openness_models table. Color intensity follows the selected metric." />
        </div>
        <div class="section-desc">Open-source model footprint by country, organization, openness and completeness.</div>
      </div>
      <div class="metric-switch" aria-label="Map metric">
        <button
          v-for="item in metricOptions"
          :key="item.key"
          class="metric-btn"
          :class="{ active: activeMetric === item.key }"
          @click="activeMetric = item.key"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <div class="map-summary">
      <div class="summary-chip">
        <span class="chip-label">Models</span>
        <strong>{{ formatNumber(summary?.total_models || 0) }}</strong>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Countries</span>
        <strong>{{ formatNumber(summary?.mapped_countries || 0) }}</strong>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Organizations</span>
        <strong>{{ formatNumber(summary?.orgs || 0) }}</strong>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Avg O</span>
        <strong>{{ score(summary?.avg_openness) }}</strong>
      </div>
    </div>

    <div class="map-layout">
      <div class="map-stage">
        <div
          v-if="fallbackTooltip.visible && fallbackTooltip.row"
          class="micro-tooltip"
          :style="{ left: `${fallbackTooltip.x}px`, top: `${fallbackTooltip.y}px` }"
        >
          <div class="micro-tooltip__header">
            <div>
              <div class="micro-tooltip__title">{{ fallbackTooltip.row.country }}</div>
              <div class="micro-tooltip__region">{{ fallbackTooltip.row.region }}</div>
            </div>
            <div class="micro-tooltip__group">{{ fallbackTooltip.row.region_compare_group || '' }}</div>
          </div>
          <div class="micro-tooltip__items">
            <span>Models</span><strong>{{ formatNumber(fallbackTooltip.row.models) }}</strong>
            <span>Organizations</span><strong>{{ formatNumber(fallbackTooltip.row.orgs) }}</strong>
            <span>Downloads</span><strong>{{ formatNumber(fallbackTooltip.row.downloads) }}</strong>
            <span>Likes</span><strong>{{ formatNumber(fallbackTooltip.row.likes) }}</strong>
            <span>Avg O</span><strong>{{ score(fallbackTooltip.row.avg_openness) }}</strong>
            <span>Avg L</span><strong>{{ score(fallbackTooltip.row.avg_completeness) }}</strong>
          </div>
        </div>
        <div ref="chartEl" class="map-canvas"></div>
        <button class="map-reset-btn" @click="resetMap" title="Reset view">↺</button>
      </div>

      <aside class="country-panel">
        <div class="panel-heading">
          <span>Country Ranking</span>
          <span class="panel-metric">{{ activeMetricLabel }}</span>
        </div>
        <div class="country-list">
          <button
            v-for="(country, idx) in pagedCountries"
            :key="country.country"
            class="country-row"
            :class="{ active: selectedCountry?.country === country.country }"
            @mouseenter="highlightCountry(country)"
            @mouseleave="downplayCountry(country)"
            @click="focusCountry(country)"
          >
            <span class="rank">{{ pageStart + idx + 1 }}</span>
            <span class="country-main">
              <strong>{{ country.country }}</strong>
              <small>{{ country.models }} models · {{ country.orgs }} orgs</small>
            </span>
            <span class="country-value">{{ metricText(country) }}</span>
          </button>
        </div>
        <div v-if="totalPages > 1" class="country-pagination">
          <PaginationBar
            :current-page="countryPage"
            :total-pages="totalPages"
            :window-size="3"
            @change="countryPage = $event"
          />
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init, registerMap } from '../lib/echarts'
import worldGeo from '../assets/world.geo.json'
import { formatNumber } from '../composables/useFormatNumber'
import InfoTip from './InfoTip.vue'
import PaginationBar from './PaginationBar.vue'

const props = defineProps({
  countries: { type: Array, default: () => [] },
  summary: { type: Object, default: () => ({}) },
  height: { type: Number, default: 430 },
  mapZoom: { type: Number, default: 1.15 },
  mapTop: { type: Number, default: 14 },
  mapBottom: { type: Number, default: 8 },
})

const metricOptions = [
  { key: 'models', label: 'Models' },
  { key: 'downloads', label: 'Downloads' },
  { key: 'likes', label: 'Likes' },
  { key: 'avg_openness', label: 'Avg O' },
  { key: 'high_completeness_ratio', label: 'L3+' },
]

const chartEl = ref(null)
const activeMetric = ref('models')
const selectedCountry = ref(null)
const countryPage = ref(1)
const fallbackTooltip = ref({ visible: false, x: 0, y: 0, row: null })
let chart = null
let mapRegistered = false
let focusToken = 0
const countryPageSize = 7

const activeMetricLabel = computed(() =>
  metricOptions.find(item => item.key === activeMetric.value)?.label || 'Models'
)

const countryAliases = {
  USA: 'United States of America',
  US: 'United States of America',
  UK: 'United Kingdom',
  UAE: 'United Arab Emirates',
}

const microCountryCenters = {
  Singapore: { center: [103.8198, 1.3521], zoom: 8.2 },
}

const mapGeo = buildChinaTerritoryGeo(worldGeo)

function toMultiPolygonCoordinates(geometry) {
  if (!geometry) return []
  if (geometry.type === 'MultiPolygon') return geometry.coordinates || []
  if (geometry.type === 'Polygon') return [geometry.coordinates || []]
  return []
}

function buildChinaTerritoryGeo(source) {
  const cloned = JSON.parse(JSON.stringify(source))
  const china = cloned.features.find(item => item.properties?.name === 'China')
  const taiwan = cloned.features.find(item => item.properties?.name === 'Taiwan')

  if (china && taiwan) {
    china.geometry = {
      type: 'MultiPolygon',
      coordinates: [
        ...toMultiPolygonCoordinates(china.geometry),
        ...toMultiPolygonCoordinates(taiwan.geometry),
      ],
    }
    cloned.features = cloned.features.filter(item => item.properties?.name !== 'Taiwan')
  }

  return cloned
}

const rankedCountries = computed(() =>
  [...props.countries].sort((a, b) => metricValue(b) - metricValue(a))
)

const totalPages = computed(() =>
  Math.max(1, Math.ceil(rankedCountries.value.length / countryPageSize))
)

const pageStart = computed(() => (countryPage.value - 1) * countryPageSize)

const pageEnd = computed(() =>
  Math.min(pageStart.value + countryPageSize, rankedCountries.value.length)
)

const pagedCountries = computed(() =>
  rankedCountries.value.slice(pageStart.value, pageEnd.value)
)

const countryByMapName = computed(() =>
  new Map(props.countries.flatMap(item => [
    [item.country, item],
    [mapNameForCountry(item), item],
  ]))
)

function mapNameForCountry(row) {
  const name = row?.country || ''
  return countryAliases[name] || name
}

function score(value) {
  if (value == null || Number.isNaN(Number(value))) return '-'
  return Number(value).toFixed(2)
}

function metricValue(row) {
  const value = row?.[activeMetric.value]
  return Number(value || 0)
}

function colorMetricValue(row) {
  const value = metricValue(row)
  if (activeMetric.value === 'avg_openness' || activeMetric.value === 'high_completeness_ratio') return value
  return Math.log1p(value)
}

function metricText(row) {
  const key = activeMetric.value
  const value = metricValue(row)
  if (key === 'avg_openness') return score(value)
  if (key === 'high_completeness_ratio') return `${(value * 100).toFixed(1)}%`
  return formatNumber(value)
}

function tooltip(row) {
  if (!row) return ''
  const item = (label, value) => `
    <div style="display:grid;grid-template-columns:92px 1fr;gap:16px;align-items:center;padding:4px 0;">
      <span style="color:#6c6a64;font-weight:700;">${label}</span>
      <strong style="color:#141413;font-family:JetBrains Mono,Consolas,monospace;text-align:right;">${value}</strong>
    </div>
  `
  return `
    <div style="min-width:220px;">
      <div style="display:flex;justify-content:space-between;gap:14px;align-items:flex-start;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #ebe6df;">
        <div>
          <div style="font-size:15px;font-weight:900;color:#141413;">${row.country}</div>
          <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#a9583e;">${row.region}</div>
        </div>
        <div style="font-size:11px;color:#6c6a64;">${row.region_compare_group || ''}</div>
      </div>
      ${item('Models', formatNumber(row.models))}
      ${item('Organizations', formatNumber(row.orgs))}
      ${item('Downloads', formatNumber(row.downloads))}
      ${item('Likes', formatNumber(row.likes))}
      ${item('Avg O', score(row.avg_openness))}
      ${item('Avg L', score(row.avg_completeness))}
    </div>
  `
}

function tooltipPosition(point, params, dom, rect, size) {
  const viewWidth = size.viewSize[0]
  const viewHeight = size.viewSize[1]
  const boxWidth = dom.offsetWidth || 244
  const boxHeight = dom.offsetHeight || 220
  const gap = 18
  let x = point?.[0] ?? viewWidth / 2
  let y = point?.[1] ?? viewHeight / 2

  if (rect) {
    const preferRight = rect.x < viewWidth * 0.58
    x = preferRight ? rect.x + rect.width + gap : rect.x - boxWidth - gap
    y = rect.y + rect.height / 2 - boxHeight / 2
  } else {
    x += gap
    y -= boxHeight / 2
  }

  x = Math.max(12, Math.min(x, viewWidth - boxWidth - 12))
  y = Math.max(12, Math.min(y, viewHeight - boxHeight - 12))
  return [x, y]
}

function hasMapFeature(row) {
  const mapName = mapNameForCountry(row)
  return mapGeo.features.some(item => item.properties?.name === mapName)
}

function setFallbackTooltip(row, point) {
  const canvasWidth = chartEl.value?.clientWidth || 0
  const canvasHeight = chartEl.value?.clientHeight || 0
  const boxWidth = 252
  const boxHeight = 220
  const gap = 16
  let x = (point?.[0] ?? canvasWidth / 2) + gap
  let y = (point?.[1] ?? canvasHeight / 2) - boxHeight / 2

  if (x + boxWidth > canvasWidth - 12) x = (point?.[0] ?? canvasWidth / 2) - boxWidth - gap
  x = Math.max(12, Math.min(x, canvasWidth - boxWidth - 12))
  y = Math.max(12, Math.min(y, canvasHeight - boxHeight - 12))

  fallbackTooltip.value = { visible: true, x, y, row }
}

function showFallbackTooltip(row, token) {
  const center = featureCenter(mapNameForCountry(row)).center
  if (!center || !chart) return
  const delays = [0, 80, 180]
  delays.forEach(delay => {
    window.setTimeout(() => {
      if (!chart || token !== focusToken || selectedCountry.value?.country !== row.country) return
      const point = chart.convertToPixel({ seriesIndex: 0 }, center)
      setFallbackTooltip(row, Array.isArray(point) ? point : null)
    }, delay)
  })
}

function scheduleTip(row, token) {
  if (!hasMapFeature(row)) {
    showFallbackTooltip(row, token)
    return
  }
  const dataIndex = dataIndexFor(row)
  if (dataIndex < 0) return
  const delays = [0, 80, 180]
  delays.forEach(delay => {
    window.setTimeout(() => {
      if (!chart || token !== focusToken || selectedCountry.value?.country !== row.country) return
      chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex })
    }, delay)
  })
}

function render() {
  if (!chart) return
  if (!mapRegistered) {
    registerMap('opengauge-world', mapGeo)
    mapRegistered = true
  }

  const values = props.countries.map(colorMetricValue)
  const maxValue = Math.max(...values, 1)
  const minPositive = Math.min(...values.filter(v => v > 0), maxValue)

  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      confine: true,
      backgroundColor: '#fffdf8',
      borderColor: '#e6dfd8',
      borderWidth: 1,
      padding: 12,
      transitionDuration: 0.08,
      textStyle: { color: '#141413', fontSize: 12 },
      extraCssText: 'border-radius:12px;box-shadow:0 18px 42px rgba(20,20,19,0.14);',
      formatter: params => tooltip(countryByMapName.value.get(params.name)),
      position: tooltipPosition,
    },
    visualMap: {
      min: minPositive,
      max: maxValue,
      show: false,
      inRange: { color: ['#ead7bd', '#dfb17a', '#cf855f', '#a9583e'] },
      outOfRange: { color: ['#efe9de'] },
    },
    series: [{
      name: activeMetricLabel.value,
      type: 'map',
      map: 'opengauge-world',
      roam: true,
      scaleLimit: { min: 1, max: 8 },
      zoom: props.mapZoom,
      top: props.mapTop,
      bottom: props.mapBottom,
      left: 0,
      right: 0,
      nameProperty: 'name',
      data: props.countries.map(row => ({
        name: mapNameForCountry(row),
        value: colorMetricValue(row),
        rawValue: metricValue(row),
      })),
      selectedMode: false,
      emphasis: {
        label: { show: false },
        itemStyle: {
          areaColor: '#a9583e',
          borderColor: '#141413',
          borderWidth: 1.2,
        },
      },
      itemStyle: {
        areaColor: '#f1eadf',
        borderColor: '#d8cec4',
        borderWidth: 0.65,
      },
      label: { show: false },
    }],
  }, true)

  if (selectedCountry.value) {
    window.setTimeout(() => focusCountry(selectedCountry.value, { render: false }), 0)
  } else {
    fallbackTooltip.value = { visible: false, x: 0, y: 0, row: null }
  }
}

function resetMap() {
  if (!chart) return
  selectedCountry.value = null
  fallbackTooltip.value = { visible: false, x: 0, y: 0, row: null }
  chart.setOption({ series: [{ zoom: props.mapZoom, center: undefined }] })
}

function highlightCountry(row) {
  chart?.dispatchAction({ type: 'highlight', seriesIndex: 0, name: mapNameForCountry(row) })
}

function downplayCountry(row) {
  if (selectedCountry.value?.country === row?.country) return
  chart?.dispatchAction({ type: 'downplay', seriesIndex: 0, name: mapNameForCountry(row) })
}

function featureCenter(mapName) {
  const feature = mapGeo.features.find(item => item.properties?.name === mapName)
  if (!feature) return microCountryCenters[mapName] || { center: undefined, zoom: 1.15 }
  const points = []
  function walk(node) {
    if (!Array.isArray(node)) return
    if (typeof node[0] === 'number' && typeof node[1] === 'number') {
      points.push(node)
      return
    }
    node.forEach(walk)
  }
  walk(feature.geometry.coordinates)
  if (!points.length) return { center: undefined, zoom: 1.15 }
  const lons = points.map(p => p[0])
  const lats = points.map(p => p[1])
  const minLon = Math.min(...lons)
  const maxLon = Math.max(...lons)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const width = Math.max(maxLon - minLon, maxLat - minLat)
  const zoom = width > 95 ? 1.45 : width > 55 ? 2.1 : width > 24 ? 3.2 : width > 10 ? 4.6 : 6.2
  return { center: [(minLon + maxLon) / 2, (minLat + maxLat) / 2], zoom }
}

function dataIndexFor(row) {
  const name = mapNameForCountry(row)
  return props.countries.findIndex(item => mapNameForCountry(item) === name)
}

function focusCountry(row, options = {}) {
  if (!row || !chart) return
  const token = ++focusToken
  const previousName = selectedCountry.value ? mapNameForCountry(selectedCountry.value) : null
  selectedCountry.value = row
  fallbackTooltip.value = { visible: false, x: 0, y: 0, row: null }
  const name = mapNameForCountry(row)
  const { center, zoom } = featureCenter(name)
  if (previousName && previousName !== name) {
    chart.dispatchAction({ type: 'downplay', seriesIndex: 0, name: previousName })
  }
  chart.dispatchAction({ type: 'hideTip' })
  chart.setOption({
    series: [{
      zoom,
      center,
    }],
  })
  chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name })
  window.requestAnimationFrame(() => {
    if (!chart || token !== focusToken) return
    scheduleTip(row, token)
  })
  if (options.render) render()
}

const ro = new ResizeObserver(() => chart?.resize())

onMounted(() => {
  chart = init(chartEl.value)
  chart.on('click', params => {
    const row = countryByMapName.value.get(params.name)
    if (row) focusCountry(row)
  })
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

watch(() => [props.countries, activeMetric.value], () => render(), { deep: true })
watch(activeMetric, () => {
  countryPage.value = 1
})
watch(totalPages, value => {
  if (countryPage.value > value) {
    countryPage.value = value
  }
})
</script>

<style scoped>
.openness-map {
  padding: 24px;
  margin-bottom: 32px;
  background:
    linear-gradient(180deg, rgba(255, 253, 248, 0.92), rgba(250, 247, 241, 0.86)),
    radial-gradient(circle at 20% 10%, rgba(204, 120, 92, 0.08), transparent 34%);
}
.map-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 18px;
}
.map-title {
  margin-bottom: 3px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.metric-switch {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: rgba(239, 233, 222, 0.72);
  flex-shrink: 0;
}
.metric-btn {
  border: 0;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: transparent;
  color: var(--text-tertiary);
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.metric-btn.active {
  background: var(--surface-dark);
  color: var(--text-inverse);
}
.map-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}
.summary-chip {
  padding: 12px 14px;
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: rgba(250, 249, 245, 0.72);
}
.chip-label {
  display: block;
  color: var(--text-tertiary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.summary-chip strong {
  display: block;
  margin-top: 3px;
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1;
}
.map-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 20px;
  align-items: stretch;
}
.map-stage {
  position: relative;
  min-height: 460px;
  border-radius: var(--radius-lg);
  background:
    radial-gradient(circle at 50% 52%, rgba(204, 120, 92, 0.08), transparent 46%),
    linear-gradient(180deg, rgba(255, 253, 248, 0.9), rgba(245, 240, 232, 0.5));
  border: 1px solid var(--border-light);
}
.micro-tooltip {
  position: absolute;
  z-index: 5;
  width: 252px;
  padding: 14px;
  border: 1px solid #e6dfd8;
  border-radius: 14px;
  background: #fffdf8;
  box-shadow: 0 18px 42px rgba(20, 20, 19, 0.14);
  pointer-events: none;
}
.micro-tooltip__header {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #ebe6df;
}
.micro-tooltip__title {
  font-size: 15px;
  font-weight: 900;
  color: #141413;
}
.micro-tooltip__region {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #a9583e;
}
.micro-tooltip__group {
  font-size: 11px;
  color: #6c6a64;
}
.micro-tooltip__items {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 8px 16px;
  align-items: center;
}
.micro-tooltip__items span {
  color: #6c6a64;
  font-weight: 700;
}
.micro-tooltip__items strong {
  color: #141413;
  font-family: JetBrains Mono, Consolas, monospace;
  text-align: right;
}
.map-stage::before {
  content: '';
  position: absolute;
  inset: 18px;
  border-radius: 50%;
  border: 1px solid rgba(204, 120, 92, 0.18);
  pointer-events: none;
}
.map-canvas {
  height: v-bind(height + 'px');
  min-height: 460px;
}
.map-reset-btn {
  position: absolute;
  bottom: 12px;
  right: 12px;
  width: 32px;
  height: 32px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: rgba(255, 253, 248, 0.92);
  color: var(--text-secondary);
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
  z-index: 2;
}
.map-reset-btn:hover {
  border-color: var(--primary);
  color: var(--primary-active);
  background: var(--surface);
}
.country-panel {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: rgba(255, 253, 248, 0.76);
  padding: 14px;
  min-width: 0;
  min-height: 0;
}
.panel-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  color: var(--text);
  font-weight: 800;
}
.panel-metric {
  color: var(--primary-active);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.country-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}
.country-pagination {
  flex-shrink: 0;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--border-light);
}
.country-pagination :deep(.og-pagination) {
  flex-wrap: nowrap;
  justify-content: center;
}
.country-pagination :deep(.og-pagination__track) {
  flex-wrap: nowrap;
  gap: 6px;
}
.country-pagination :deep(.og-pagination__btn) {
  min-width: 36px;
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 12px;
  font-size: 13px;
}
.country-row {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  border-radius: var(--radius);
  padding: 9px 8px;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
}
.country-row:hover {
  background: var(--surface-card);
}
.country-row.active {
  background: color-mix(in srgb, var(--primary-soft) 64%, var(--surface));
  box-shadow: inset 3px 0 0 var(--primary);
}
.rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--surface-dark);
  color: var(--text-inverse);
  font-size: 11px;
  font-weight: 800;
}
.country-main {
  min-width: 0;
}
.country-main strong,
.country-main small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.country-main small {
  color: var(--text-tertiary);
  font-size: 11px;
}
.country-value {
  color: var(--primary-active);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 800;
}
@media (max-width: 1100px) {
  .map-layout { grid-template-columns: 1fr; }
  .country-panel { order: 2; }
}
@media (max-width: 760px) {
  .map-header { flex-direction: column; }
  .metric-switch { flex-wrap: wrap; border-radius: var(--radius-lg); }
  .map-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
