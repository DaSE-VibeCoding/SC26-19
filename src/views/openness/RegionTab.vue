<template>
  <div class="region-tab">
    <div v-if="loading" class="loading-state">加载中...</div>
    <template v-else-if="regions.length">
      <div class="region-cards">
        <div
          v-for="r in regions"
          :key="r.name"
          class="region-card card"
          :class="{ active: selectedRegion === r.name }"
          @click="selectedRegion = selectedRegion === r.name ? '' : r.name"
        >
          <div class="rc-name">{{ regionLabel(r.name) }}</div>
          <div class="rc-count">{{ formatNumber(r.count) }}</div>
          <div class="rc-share">{{ t('Share', '占比') }} {{ ((r.share || 0) * 100).toFixed(1) }}%</div>
        </div>
      </div>

      <div class="grid grid-2 gap-20" style="margin-top:24px">
        <HorizontalBarChart
          :title="t('Model scale by region', '各地区模型规模')"
          :data="scaleData"
          :height="280"
          :barColor="CHART_COLORS.coral"
        />
        <StackedBarChart
          :title="t('Openness share by region', '各地区开放性占比')"
          :categories="regionNames"
          :series="openRatioSeries"
          :height="280"
          :percentage="true"
        />
      </div>

      <section class="card region-showcase" style="margin-top:24px">
        <div class="section-header region-showcase-header">
          <div>
            <div class="section-title" style="margin-bottom:4px">{{ t('Completeness composition and representative models by region', '各地区完整性等级构成与代表模型') }}</div>
            <div class="section-desc">{{ t('Combine completeness composition and representative regional models in one panel for easier comparison.', '把等级构成和地区代表模型放进同一个面板里，便于横向比较和连续阅读。') }}</div>
          </div>
          <span class="rep-count">{{ displayRegions.length }} {{ t('regions', '个地区') }}</span>
        </div>

        <div class="region-showcase-body">
          <div class="region-showcase-chart">
            <StackedBarChart
              :title="t('Completeness distribution by region', '各地区完整性等级构成')"
              :categories="regionNames"
              :series="levelSeries"
              :height="300"
              :percentage="true"
            />
          </div>

          <div class="region-showcase-list">
            <div class="rep-grid">
              <article
                v-for="r in displayRegions"
                :key="r.name"
                class="rep-region"
              >
                <div class="rep-region-head">
                  <div>
                    <div class="rep-region-name">{{ regionLabel(r.name) }}</div>
                    <div class="rep-region-meta">{{ formatNumber(r.count) }} {{ t('models', '个模型') }}</div>
                  </div>
                </div>

                <div v-if="representativeModels(r).length" class="rep-model-list">
                  <table class="table rep-region-table">
                    <thead>
                      <tr>
                        <th style="width:32px">#</th>
                        <th style="width:30%">{{ t('Model', '模型') }}</th>
                        <th style="width:25%">{{ t('Organization', '机构') }}</th>
                        <th style="width:22%">{{ t('Task', '任务') }}</th>
                        <th style="width:23%;text-align:right">{{ t('Likes', '点赞数') }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(m, index) in representativeModels(r)"
                        :key="`${r.name}-${m.model_name || m}-${index}`"
                      >
                        <td>{{ index + 1 }}</td>
                        <td class="cell-wrap">
                          <span v-if="countryCode(m.country)" class="fi model-flag" :class="'fi-' + countryCode(m.country)"></span>{{ m.model_name || m }}
                        </td>
                        <td class="cell-wrap">{{ m.org_name || 'Unknown org' }}</td>
                        <td><span v-if="m.task_category" class="badge badge-gray">{{ m.task_category }}</span></td>
                        <td style="text-align:right;font-variant-numeric:tabular-nums">{{ formatNumber(m.likes || 0) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div v-else class="text-muted">暂无代表模型</div>
              </article>
            </div>
          </div>
        </div>
      </section>
    </template>

    <div v-else class="empty-state">暂无数据</div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getOpennessRegion } from '../../api/stats'
import { formatNumber } from '../../composables/useFormatNumber'
import { countryCode } from '../../composables/useCountryFlag'
import { useLocale } from '../../composables/useLocale'
import HorizontalBarChart from '../../components/HorizontalBarChart.vue'
import StackedBarChart from '../../components/StackedBarChart.vue'

const loading = ref(true)
const regions = ref([])
const selectedRegion = ref('')
const { t } = useLocale()

const REGION_LABELS = {
  China: '中国', US: '美国', 'United States': '美国', Europe: '欧洲', Other: '其他', 'Other Regions': '其他地区',
}
function regionLabel(name) { return t(name, REGION_LABELS[name] || name) }

const displayRegions = computed(() =>
  selectedRegion.value
    ? regions.value.filter((r) => r.name === selectedRegion.value)
    : regions.value
)

const regionNames = computed(() => regions.value.map((r) => regionLabel(r.name)))

const scaleData = computed(() =>
  regions.value.map((r) => ({ name: regionLabel(r.name), value: r.count }))
)

const CHART_COLORS = {
  coral: '#cc785c',
  coralDark: '#a9583e',
  teal: '#5db8a6',
  amber: '#e8a55a',
  muted: '#8e8b82',
}

const openRatioSeries = computed(() => [
  {
    name: t('High openness', '高开放'),
    data: regions.value.map((r) => +((r.openness_ratio || 0) * 100).toFixed(1)),
    color: CHART_COLORS.teal,
  },
  {
    name: t('Low openness', '低开放'),
    data: regions.value.map((r) => +((1 - (r.openness_ratio || 0)) * 100).toFixed(1)),
    color: CHART_COLORS.muted,
  },
])

const LEVEL_COLORS = {
  L1: CHART_COLORS.muted,
  L2: CHART_COLORS.amber,
  L3: CHART_COLORS.coral,
  L4: CHART_COLORS.teal,
  L5: CHART_COLORS.coralDark,
}

const levelSeries = computed(() => {
  const levels = ['L1', 'L2', 'L3', 'L4', 'L5']
  return levels.map((level) => ({
    name: level,
    data: regions.value.map((r) => (r.level_dist && r.level_dist[level]) || 0),
    color: LEVEL_COLORS[level],
  }))
})

function representativeModels(region) {
  return region?.top_models || []
}

onMounted(async () => {
  try {
    const res = await getOpennessRegion()
    regions.value = (res.regions || res || []).map((r) => ({
      ...r,
      name: r.region || r.name,
      level_dist: Array.isArray(r.level_dist)
        ? Object.fromEntries(r.level_dist.map((d) => [d.level, d.count]))
        : (r.level_dist || {}),
      top_models: (r.top_models || []).map((m) => (
        typeof m === 'string' ? { model_name: m } : m
      )),
    }))
  } catch {
    regions.value = []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.region-tab {
  animation: fadeIn 0.35s var(--ease) both;
}

.loading-state,
.empty-state {
  padding: 60px 0;
  color: var(--text-tertiary);
  font-size: 15px;
  text-align: center;
}

.region-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.region-card {
  flex: 1;
  min-width: 140px;
  padding: 16px 20px;
  cursor: pointer;
  text-align: center;
  transition: all 0.15s var(--ease);
}

.region-card.active {
  border-color: var(--blue);
  box-shadow: 0 0 0 2px var(--blue-light);
}

.rc-name {
  color: var(--text);
  font-size: 14px;
  font-weight: 700;
}

.rc-count {
  margin: 4px 0;
  color: var(--text);
  font-size: 28px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.rc-share {
  color: var(--text-tertiary);
  font-size: 12px;
}

.region-showcase {
  padding: 24px;
}

.region-showcase-header {
  align-items: flex-start;
  margin-bottom: 18px;
}

.region-showcase-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.region-showcase-chart,
.region-showcase-list {
  min-width: 0;
}

.region-showcase-chart :deep(.stacked-bar-chart) {
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.rep-count {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--surface-card);
  color: var(--text-tertiary);
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

.rep-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.rep-region {
  padding: 16px;
  border: 1px solid var(--border-light);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.55);
}

.rep-region-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.rep-region-name {
  color: var(--text);
  font-size: 18px;
  font-weight: 800;
  line-height: 1.1;
}

.rep-region-meta {
  margin-top: 4px;
  color: var(--text-tertiary);
  font-size: 12px;
}

.rep-model-list {
  max-height: 360px;
  overflow-y: auto;
}
.rep-region-table {
  width: 100%;
  table-layout: fixed;
}
.rep-region-table :deep(th),
.rep-region-table :deep(td) {
  padding: 6px 8px;
  font-size: 12px;
}
.rep-model-list :deep(thead) {
  position: sticky; top: 0; z-index: 2;
}
.rep-model-list :deep(thead th) {
  background: var(--surface);
  box-shadow: 0 1px 0 var(--border-light);
}

.cell-wrap {
  word-break: break-word;
  overflow-wrap: break-word;
  line-height: 1.4;
}

.model-name {
  color: var(--text);
  font-weight: 600;
}

.model-flag {
  margin-right: 6px;
  font-size: 14px;
  vertical-align: middle;
}

.badge-gray {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.text-muted {
  color: var(--text-tertiary);
  font-size: 13px;
}

@media (max-width: 1024px) {
  .rep-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .region-cards {
    flex-direction: column;
  }

  .rep-grid {
    grid-template-columns: 1fr;
  }
}
</style>
