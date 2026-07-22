<template>
  <div class="overview-tab">
    <div v-if="loading" class="loading-state">加载中...</div>
    <template v-else-if="hasData">
      <!-- Summary Cards -->
      <SummaryCardRow :cards="summaryCards" />

      <div style="margin-top:24px">
        <AsyncState :loading="geoState.loading.value" :error="geoState.error.value" :height="720" @retry="loadGeo">
          <OpennessWorldMap
            :summary="geoState.data.value?.summary || {}"
            :countries="geoState.data.value?.countries || []"
          />
          <OpennessOrgRankingPaged :rows="geoState.data.value?.orgs || []" />
        </AsyncState>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-2 gap-20" style="margin-top:24px">
        <HorizontalBarChart
          :title="t('🏢 Top Organizations (Top 15 by Model Count)', '🏢 头部机构（模型数量 Top 15）')"
          :data="topOrgsData"
          :height="420"
          :barColor="CHART_COLORS.coral"
        />
        <div class="stacked-charts">
          <StackedBarChart
            :title="t('📊 Completeness Distribution', '📊 完整性分布')"
            :categories="completenessCategories"
            :series="completenessSeries"
            :height="190"
          />
          <StackedBarChart
            :title="t('📊 Openness Distribution', '📊 开放性分布')"
            :categories="opennessCategories"
            :series="opennessSeries"
            :height="190"
            style="margin-top:20px"
          />
        </div>
      </div>

      <!-- Task Category Distribution -->
      <div style="margin-top:24px">
        <HorizontalBarChart
          :title="t('🏷️ Task Distribution', '🏷️ 任务类型分布')"
          :data="taskCategoryData"
          :height="240"
          :barColor="CHART_COLORS.amber"
        />
      </div>

      <!-- Grade Matrix + Quadrant Summary -->
      <div v-if="matrixData" style="margin-top:24px">
        <div class="matrix-quad-layout">
          <!-- Left: Matrix -->
          <div class="card matrix-panel">
            <div class="section-title">{{ t('📊 Level Matrix', '📊 等级矩阵') }} <span class="matrix-axes">{{ t('Columns: Completeness (L1→L5)  Rows: Openness (O1→O3)', '横轴: 完整性 (L1→L5)　纵轴: 开放性 (O1→O3)') }}</span></div>
            <div class="matrix-scroll">
              <div class="matrix-grid">
                <div class="matrix-corner"></div>
                <a v-for="l in matrixData.l_levels" :key="'h-'+l" class="matrix-col-header header-link" :href="rankUrl([l], [])" target="_blank" :title="`查看 ${l} 排行榜`">{{ l }}</a>
                <template v-for="o in matrixData.o_levels" :key="'row-'+o">
                  <a class="matrix-row-header header-link" :href="rankUrl([], [o])" target="_blank" :title="`查看 ${o} 排行榜`">{{ o }}</a>
                  <div
                    v-for="l in matrixData.l_levels" :key="l+o"
                    class="matrix-cell"
                    :style="cellBgStyle(l, o)"
                    @click="navigateToRank([l], [o])"
                    :title="`点击查看 ${l}${o} 排行榜`"
                  >
                    <span class="cell-count">{{ getCellCount(l, o) }}</span>
                    <span class="cell-ratio">{{ t('Share', '占比') }} {{ (getCellRatio(l, o) * 100).toFixed(1) }}%</span>
                    <div v-if="getCellModels(l, o).length" class="cell-models">
                      <div v-for="(m, i) in getCellModels(l, o)" :key="i" class="cell-model">
                        <span class="model-index">{{ i + 1 }}.</span>
                        <router-link v-if="m.model_id" :to="modelLink(m.model_id)" target="_blank" class="model-link" @click.stop>{{ m.name }}</router-link>
                        <span v-else>{{ m.name || m }}</span>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>

          <!-- Right: Quadrant 2×2 -->
          <div class="card quadrant-wrapper">
            <div class="section-title">{{ t('🧭 Quadrant Summary', '🧭 象限摘要') }}</div>
            <div class="quadrant-grid">
              <div
                v-for="q in quadrantCards" :key="q.name"
                class="quadrant-card"
                :class="'quadrant-card--' + q.colorClass"
                @click="navigateToQuadrant(q)"
                :title="`点击查看${q.label}排行榜`"
              >
                <div class="q-header">
                  <div class="q-label">{{ q.label }}</div>
                  <div class="q-count-row">
                    <span class="q-count">{{ q.count }}</span>
                    <span class="q-ratio">{{ t('Share', '占比') }} {{ (q.ratio * 100).toFixed(1) }}%</span>
                  </div>
                </div>
                <div v-if="q.topModels.length" class="q-models">
                  <div v-for="(m, i) in q.topModels" :key="i" class="q-model">
                    <span class="model-index">{{ i + 1 }}.</span>
                    <router-link v-if="m.model_id" :to="modelLink(m.model_id)" target="_blank" class="model-link" @click.stop>{{ m.model_name || m.name }}</router-link>
                    <span v-else>{{ m.model_name || m.name || m }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </template>
    <div v-else class="empty-state">暂无数据</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getModelsOpennessGeo, getOpennessOverview, getOpennessMatrix } from '../../api/stats'
import { formatNumber } from '../../composables/useFormatNumber'
import { useAsyncData } from '../../composables/useAsyncData'
import { useLocale } from '../../composables/useLocale'
import AsyncState from '../../components/AsyncState.vue'
import SummaryCardRow from '../../components/SummaryCardRow.vue'
import HorizontalBarChart from '../../components/HorizontalBarChart.vue'
import StackedBarChart from '../../components/StackedBarChart.vue'
import OpennessWorldMap from '../../components/OpennessWorldMap.vue'
import OpennessOrgRankingPaged from '../../components/OpennessOrgRankingPaged.vue'
import { buildRepoDetailRoute } from '../../utils/repoRoute'

const emit = defineEmits(['navigate'])
const { t } = useLocale()

const loading = ref(true)
const data = ref({})
const matrixData = ref(null)
const geoState = useAsyncData(getModelsOpennessGeo, {
  default: { summary: {}, countries: [], regions: [], orgs: [] },
})
const hasData = computed(() => Object.keys(data.value).length > 0)

function loadGeo() {
  geoState.execute()
}

const summaryCards = computed(() => [
  { emoji: '📦', label: '总模型数', value: formatNumber(data.value.total_models) },
  { emoji: '🏢', label: '总机构数', value: formatNumber(data.value.total_orgs) },
  { emoji: '🟢', label: '高开放占比', value: ((data.value.open_ratio || 0) * 100).toFixed(1) + '%' },
  { emoji: '⭐', label: '高完整性数量', value: formatNumber(data.value.high_level_count) },
])

const topOrgsData = computed(() =>
  (data.value.top_orgs || []).slice(0, 15).map(o => ({
    name: o.org_name || o.name || o.org,
    value: o.model_count || o.count,
  }))
)

const CHART_COLORS = {
  coral: '#cc785c',
  teal: '#5db8a6',
  amber: '#e8a55a',
}

const completenessCategories = computed(() =>
  (data.value.completeness_dist || []).map(d => d.level || d.name)
)
const completenessSeries = computed(() => [{
  name: t('Models', '模型数'),
  data: (data.value.completeness_dist || []).map(d => d.count || d.value),
  color: CHART_COLORS.coral,
}])

const OPENNESS_LEVELS = ['O1', 'O2', 'O3', 'O4']
const opennessCategories = computed(() => OPENNESS_LEVELS)
const opennessSeries = computed(() => [{
  name: t('Models', '模型数'),
  data: OPENNESS_LEVELS.map(level => {
    const item = (data.value.openness_dist || []).find(d => (d.level || d.name) === level)
    return item ? Number(item.count ?? item.value ?? 0) : 0
  }),
  color: CHART_COLORS.teal,
}])

const taskCategoryData = computed(() =>
  (data.value.task_category_dist || []).map(d => ({
    name: d.name,
    value: d.count || d.value,
  }))
)

// Matrix helpers
function getCell(l, o) {
  return (matrixData.value?.matrix || []).find(c => c.l === l && c.o === o)
}
function getCellCount(l, o) { return getCell(l, o)?.count || 0 }
function getCellRatio(l, o) { return getCell(l, o)?.ratio || 0 }
function getCellModels(l, o) { return getCell(l, o)?.top_models || [] }

function cellBgStyle(l, o) {
  const ratio = getCellRatio(l, o)
  // Keep low-density cells visible while preserving ratio contrast.
  const alpha = Math.min(0.48, 0.08 + ratio * 0.85)
  return { background: `rgba(99,102,241,${alpha.toFixed(3)})` }
}

function modelLink(modelId) {
  if (!modelId) return ''
  const parts = modelId.split('/')
  if (parts.length === 2) return `/repo/models/${parts[0]}/${parts[1]}`
  return ''
}

function navigateToRank(lLevels, oLevels) {
  window.open(rankUrl(lLevels, oLevels), '_blank')
}

function rankUrl(lLevels, oLevels) {
  const params = new URLSearchParams()
  params.set('tab', 'l5rank')
  if (lLevels.length) params.set('l_levels', lLevels.join(','))
  if (oLevels.length) params.set('o_levels', oLevels.join(','))
  return `/openness?${params.toString()}`
}

const quadrantConfig = (name) => ({
  '低完整-高开放': { label: t('Low Completeness × High Openness', '低完整 × 高开放'), colorClass: 'tl', lRange: ['L1', 'L2'], oRange: ['O2', 'O3'] },
  '高完整-高开放': { label: t('High Completeness × High Openness', '高完整 × 高开放'), colorClass: 'tr', lRange: ['L3', 'L4', 'L5'], oRange: ['O2', 'O3'] },
  '低完整-低开放': { label: t('Low Completeness × Low Openness', '低完整 × 低开放'), colorClass: 'bl', lRange: ['L1', 'L2'], oRange: ['O1'] },
  '高完整-低开放': { label: t('High Completeness × Low Openness', '高完整 × 低开放'), colorClass: 'br', lRange: ['L3', 'L4', 'L5'], oRange: ['O1'] },
}[name])

const quadrantCards = computed(() => {
  const quads = matrixData.value?.quadrants || []
  return ['低完整-高开放', '高完整-高开放', '低完整-低开放', '高完整-低开放'].map(name => {
    const q = quads.find(x => x.name === name) || { count: 0, ratio: 0, top_models: [] }
    const cfg = quadrantConfig(name)
    return {
      name,
      label: cfg.label,
      colorClass: cfg.colorClass,
      count: q.count,
      ratio: q.ratio,
      topModels: q.top_models || [],
      lRange: cfg.lRange,
      oRange: cfg.oRange,
    }
  })
})

function navigateToQuadrant(q) {
  const params = new URLSearchParams()
  params.set('tab', 'l5rank')
  if (q.lRange.length) params.set('l_levels', q.lRange.join(','))
  if (q.oRange.length) params.set('o_levels', q.oRange.join(','))
  window.open(`/openness?${params.toString()}`, '_blank')
}

onMounted(async () => {
  try {
    const [overview, matrix] = await Promise.all([
      getOpennessOverview(),
      getOpennessMatrix(),
    ])
    data.value = overview
    matrixData.value = matrix
  } catch { /* empty */ }
  loading.value = false
  loadGeo()
})
</script>

<style scoped>
.overview-tab { animation: fadeIn 0.35s var(--ease) both; }
.loading-state, .empty-state {
  text-align: center; padding: 60px 0;
  color: var(--text-tertiary); font-size: 15px;
}
.stacked-charts {
  display: flex; flex-direction: column;
}

/* Matrix + Quadrant side-by-side */
.matrix-quad-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(360px, 0.9fr);
  gap: 24px;
  align-items: stretch;
}

/* Matrix */
.matrix-panel,
.quadrant-wrapper {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 24px;
}
.matrix-scroll {
  overflow-x: auto;
  flex: 1;
}
.matrix-grid {
  display: grid;
  grid-template-columns: 48px repeat(5, minmax(140px, 1fr));
  grid-template-rows: 52px;
  grid-auto-rows: 260px;
  gap: 4px;
  margin-top: 16px;
  min-width: 760px;
  align-items: stretch;
}
.matrix-corner {
  background: var(--bg-tertiary); border-radius: 6px 0 0 0;
}
.matrix-axes {
  font-size: 11px; font-weight: 500; color: var(--text-tertiary); margin-left: 8px;
}
.matrix-col-header, .matrix-row-header {
  display: flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 800; color: var(--text-secondary);
  padding: 8px 4px;
  min-height: 0;
}
.header-link {
  text-decoration: none; color: var(--text-secondary);
  cursor: pointer; transition: all 0.15s var(--ease);
}
.header-link:hover { color: var(--blue); background: rgba(99,102,241,0.08); }
.matrix-col-header { background: var(--bg-tertiary); border-radius: 6px 6px 0 0; }
.matrix-row-header { background: var(--bg-tertiary); border-radius: 6px 0 0 6px; }
.matrix-cell {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px 10px;
  cursor: pointer;
  transition: all 0.15s var(--ease);
  display: flex; flex-direction: column;
  overflow: hidden;
  height: 100%;
  min-height: 0;
}
.matrix-cell:hover {
  border-color: var(--blue); box-shadow: 0 0 0 2px rgba(99,102,241,0.18);
  transform: translateY(-1px);
}
.cell-count { font-size: 24px; font-weight: 800; color: var(--text); line-height: 1.1; }
.cell-ratio { font-size: 12px; color: var(--text-tertiary); margin-top: 3px; }
.cell-models {
  flex: 1;
  min-height: 0;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(148, 163, 184, 0.24);
  overflow-y: auto;
  overflow-x: hidden;
}
.cell-model {
  font-size: 13px;
  color: #5f6472;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.65;
}
.model-index {
  display: inline-block;
  min-width: 20px;
  color: #858b98;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.model-link { color: #c65f3a; text-decoration: none; font-weight: 500; }
.model-link:hover { text-decoration: underline; }

/* Quadrant 2×2 */
.quadrant-wrapper { min-width: 0; }
.quadrant-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; flex: 1;
}
.quadrant-card {
  padding: 0; cursor: pointer;
  transition: all 0.15s var(--ease);
  border-left: 4px solid transparent;
  border-radius: 8px;
  background: var(--bg-secondary);
  min-height: 150px;
  max-height: 360px;
  overflow-y: auto;
}
.quadrant-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.quadrant-card--tl { border-left-color: #6366F1; }
.quadrant-card--tr { border-left-color: #10B981; }
.quadrant-card--bl { border-left-color: #F59E0B; }
.quadrant-card--br { border-left-color: #EF4444; }
.q-header {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 16px 16px 10px;
  background: var(--bg-secondary);
}
.q-label { font-size: 14px; font-weight: 800; color: var(--text); line-height: 1.35; }
.q-count-row { display: flex; align-items: baseline; gap: 6px; margin-top: 4px; }
.q-count { font-size: 28px; font-weight: 800; color: var(--text); }
.q-ratio { font-size: 12px; color: var(--text-tertiary); }
.q-models {
  margin: 0 16px;
  padding: 8px 0 16px;
  border-top: 1px solid rgba(148, 163, 184, 0.24);
}
.q-model {
  font-size: 13px;
  color: #5f6472;
  line-height: 1.65;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 1024px) {
  .matrix-quad-layout { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .matrix-grid { min-width: 680px; }
  .cell-count { font-size: 20px; }
  .matrix-grid { grid-auto-rows: 230px; }
  .quadrant-grid { grid-template-columns: 1fr; }
}
</style>
