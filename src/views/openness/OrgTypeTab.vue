<template>
  <div class="orgtype-tab">
    <div v-if="loading" class="loading-state">加载中...</div>
    <template v-else-if="types.length">
      <!-- Type Cards -->
      <div class="type-cards">
        <div v-for="t in types" :key="t.name" class="type-card card">
          <div class="tc-name">{{ orgTypeLabel(t.name) }}</div>
          <div class="tc-count">{{ formatNumber(t.count) }} {{ tr('Models', '个模型') }}</div>
          <div class="tc-orgs">{{ formatNumber(t.org_count) }} {{ tr('organizations', '个机构') }}</div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-2 gap-20" style="margin-top:24px">
        <HorizontalBarChart
          :title="tr('📊 Models by Type', '📊 各类型模型数量')"
          :data="countData"
          :height="280"
          :barColor="CHART_COLORS.coral"
        />
        <div class="card" style="padding:24px">
          <div class="section-title">{{ tr('📈 Openness and Completeness Share', '📈 开放性与完整性占比') }}</div>
          <div ref="ratioChartEl" style="height:260px"></div>
        </div>
      </div>

      <!-- Representative Orgs -->
      <div class="section-title" style="margin-top:32px">{{ tr('🏆 Representative Organizations by Type', '🏆 各类型代表机构') }}</div>
      <div class="grid grid-2 gap-20">
        <div v-for="t in types" :key="t.name" class="card" style="padding:20px">
          <div class="rep-type-name">{{ orgTypeLabel(t.name) }}</div>
          <div class="rep-org-scroll" v-if="t.top_orgs?.length">
            <table class="table">
              <thead>
                <tr>
                  <th class="rank-col">#</th>
                  <th>{{ tr('Organization', '机构') }}</th>
                  <th style="text-align:right">{{ tr('Models', '模型数') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(org, idx) in t.top_orgs" :key="org.name || org">
                  <td class="rank-col rank-cell">{{ idx + 1 }}</td>
                  <td><span v-if="countryCode(org.country)" class="fi model-flag" :class="'fi-' + countryCode(org.country)"></span>{{ org.name || org }}</td>
                  <td style="text-align:right">{{ formatNumber(org.count || 0) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="text-muted">暂无数据</div>
        </div>
      </div>
    </template>
    <div v-else class="empty-state">暂无数据</div>
  </div>
</template>

<script setup>
import { init as echartsInit } from '../../lib/echarts'
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { getOpennessOrgType } from '../../api/stats'
import { formatNumber } from '../../composables/useFormatNumber'
import { countryCode } from '../../composables/useCountryFlag'
import HorizontalBarChart from '../../components/HorizontalBarChart.vue'
import { useLocale } from '../../composables/useLocale'

const loading = ref(true)
const types = ref([])
const ratioChartEl = ref(null)
let ratioChart = null
const { locale, t: tr } = useLocale()
const TYPE_LABELS = { company: '公司', user: '用户', community: '社区', university: '高校', 'non-profit': '非营利组织' }
const orgTypeLabel = (name) => tr(name, TYPE_LABELS[name] || name)

const CHART_COLORS = {
  coral: '#cc785c',
  teal: '#5db8a6',
  hairline: '#e6dfd8',
  ink: '#141413',
  body: '#3d3d3a',
  muted: '#6c6a64',
  mutedSoft: '#8e8b82',
}

const countData = computed(() =>
  types.value.map(t => ({ name: orgTypeLabel(t.name), value: t.count }))
)

function renderRatioChart() {
  if (!ratioChart || !types.value.length) return
  const names = types.value.map(t => orgTypeLabel(t.name))
  ratioChart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#faf9f5', borderColor: CHART_COLORS.hairline, borderWidth: 1,
      textStyle: { color: CHART_COLORS.ink, fontSize: 12 },
    },
    legend: { bottom: 0, textStyle: { fontSize: 12, color: CHART_COLORS.muted } },
    grid: { left: 60, right: 20, top: 10, bottom: 40 },
    xAxis: {
      type: 'category',
      data: names,
      axisLabel: { fontSize: 11, color: CHART_COLORS.body },
      axisLine: { lineStyle: { color: CHART_COLORS.hairline } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { formatter: '{value}%', fontSize: 11, color: CHART_COLORS.mutedSoft },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#ebe6df' } },
    },
    series: [
      {
        name: tr('O2-O3 share', 'O2-O3占比'),
        type: 'bar',
        data: types.value.map(t => ((t.o23_ratio || 0) * 100).toFixed(1)),
        itemStyle: { color: CHART_COLORS.teal, borderRadius: [4, 4, 0, 0] },
        barWidth: 20,
      },
      {
        name: tr('L3-L5 share', 'L3-L5占比'),
        type: 'bar',
        data: types.value.map(t => ((t.l35_ratio || 0) * 100).toFixed(1)),
        itemStyle: { color: CHART_COLORS.coral, borderRadius: [4, 4, 0, 0] },
        barWidth: 20,
      },
    ],
  }, true)
}

const ro = new ResizeObserver(() => ratioChart?.resize())
watch(locale, renderRatioChart)

onMounted(async () => {
  try {
    const res = await getOpennessOrgType()
    types.value = (res.types || res || []).map(t => ({
      ...t,
      name: t.org_type || t.name,
      top_orgs: (t.top_orgs || []).map(o => ({
        name: o.org_name || o.name,
        count: o.model_count || o.count,
        country: o.country || '',
      })),
    }))
  } catch { /* empty */ }
  loading.value = false
  await nextTick()
  if (ratioChartEl.value) {
    ratioChart = echartsInit(ratioChartEl.value)
    ro.observe(ratioChartEl.value)
    renderRatioChart()
  }
})

onBeforeUnmount(() => {
  ro.disconnect()
  if (ratioChart) { ratioChart.dispose(); ratioChart = null }
})
</script>

<style scoped>
.orgtype-tab { animation: fadeIn 0.35s var(--ease) both; }
.loading-state, .empty-state {
  text-align: center; padding: 60px 0;
  color: var(--text-tertiary); font-size: 15px;
}
.type-cards { display: flex; gap: 12px; flex-wrap: wrap; }
.type-card {
  flex: 1; min-width: 140px; padding: 16px 20px;
  text-align: center;
}
.tc-name { font-size: 14px; font-weight: 700; color: var(--text); }
.tc-count { font-size: 22px; font-weight: 800; color: var(--text); margin: 4px 0; font-variant-numeric: tabular-nums; }
.tc-orgs { font-size: 12px; color: var(--text-tertiary); }
.rep-type-name { font-size: 14px; font-weight: 700; color: var(--text); margin-bottom: 10px; }
.rep-org-scroll { max-height: 260px; overflow-y: auto; }
.rep-org-scroll :deep(thead) {
  position: sticky; top: 0; z-index: 2;
}
.rep-org-scroll :deep(thead th) {
  background: var(--surface);
  box-shadow: 0 1px 0 var(--border-light);
}
.rep-org-scroll :deep(.rank-col) {
  width: 52px;
  min-width: 52px;
  max-width: 52px;
  overflow: visible;
  text-align: left;
  text-overflow: clip;
  white-space: nowrap;
}
.rep-org-scroll :deep(.rank-cell) {
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.text-muted { color: var(--text-tertiary); font-size: 13px; }
.model-flag { font-size: 14px; margin-right: 6px; vertical-align: middle; }
</style>
