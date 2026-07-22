<template>
  <div class="quadrant-tab">
    <div class="toolbar">
      <div class="metric-toggle">
        <button class="toggle-btn" :class="{ active: metric === 'likes' }" @click="metric = 'likes'">
          Likes
        </button>
        <button class="toggle-btn" :class="{ active: metric === 'downloads' }" @click="metric = 'downloads'">
          Downloads
        </button>
      </div>

      <div class="search-wrap">
        <input
          v-model.trim="searchQuery"
          class="input search-input"
          type="text"
          :placeholder="t('Search model or org', '搜索模型或机构')"
          @keydown.esc="clearSearch"
        >
        <button v-if="searchQuery || activeModelId" class="clear-btn" @click="clearSearch">{{ t('Clear', '清除') }}</button>
        <div v-if="searchResults.length" class="search-results">
          <button
            v-for="item in searchResults"
            :key="item.model_id"
            class="search-result"
            @click="selectModel(item)"
          >
            <strong>{{ item.display_name }}</strong>
            <span>{{ item.story_org || item.org_name || 'Unknown org' }}</span>
          </button>
        </div>
      </div>
    </div>

    <div v-if="loading" class="loading-state">加载中...</div>
    <template v-else>
      <BubbleChart
        v-if="bubbleData.length"
        :title="t('Four-quadrant Bubble Chart', '四象限气泡图')"
        :subtitle="t('Bubble size represents overall popularity. Search to highlight a model.', '气泡大小代表综合热度，支持搜索后高亮单个模型。')"
        :data="bubbleData"
        :metric-key="metric"
        :highlight-id="activeModelId"
        mode="strict"
      />

      <div class="card quadrant-matrix" v-if="orderedQuadrants.length">
        <div class="matrix-header">
          <div>
            <h3 class="matrix-title">{{ t('Quadrant Model Details', '四象限模型明细') }}</h3>
            <p class="matrix-desc">{{ t('The table follows the quadrant order in the bubble chart for easy comparison.', '表格顺序与上方气泡图象限保持一致，便于上下对照查看。') }}</p>
          </div>
          <span class="matrix-metric">{{ t('By', '按') }} {{ sortLabel }} {{ sortDir === 'asc' ? t('ascending', '升序') : t('descending', '降序') }}</span>
        </div>
        <div class="matrix-grid">
          <div v-for="q in orderedQuadrants" :key="q.name" class="quadrant-section">
            <div class="qs-header">
              <span class="qs-dot" :style="{ background: q.color }"></span>
              <span class="qs-name">{{ q.label || q.name }}</span>
              <span class="qs-count">{{ q.models?.length || 0 }} {{ t('models', '个模型') }}</span>
            </div>
            <div class="quadrant-table-scroll" v-if="q.models?.length">
              <table class="table quadrant-table">
                <thead>
                  <tr>
                    <th class="rank-col">#</th>
                    <th class="sortable-th" @click="toggleSort('model')">
                      <span class="sort-label">
                        {{ t('Model / Organization', '模型 / 机构') }}
                        <span class="sort-icon">{{ sortIcon('model') }}</span>
                      </span>
                    </th>
                    <th class="metric-col sortable-th" @click="toggleSort('likes')">
                      <span class="sort-label sort-label--right">
                        Likes
                        <span class="sort-icon">{{ sortIcon('likes') }}</span>
                      </span>
                    </th>
                    <th class="metric-col sortable-th" @click="toggleSort('downloads')">
                      <span class="sort-label sort-label--right">
                        Downloads
                        <span class="sort-icon">{{ sortIcon('downloads') }}</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(m, idx) in sortedQuadrantModels(q.models)"
                    :key="m.model_id || m.model || m.name"
                    :class="{ 'model-active': activeModelId && activeModelId === m.model_id }"
                  >
                    <td class="rank-col rank-cell">{{ idx + 1 }}</td>
                    <td class="model-cell">
                      <div class="model-topline">
                        <span v-if="countryCode(m.country)" class="fi model-flag" :class="'fi-' + countryCode(m.country)"></span>
                        <span class="model-name">{{ m.model || m.name }}</span>
                        <span v-if="m.task_category" class="badge badge-gray task-badge">{{ m.task_category }}</span>
                      </div>
                      <div class="model-meta">
                        <span>{{ m.org || 'Unknown org' }}</span>
                        <span class="meta-separator">·</span>
                        <span>{{ countryCodeUpper(m.country) || 'Unknown' }}</span>
                      </div>
                    </td>
                    <td class="metric-col metric-cell">
                      <strong>{{ formatNumber(m.likes) }}</strong>
                      <span>Likes</span>
                    </td>
                    <td class="metric-col metric-cell">
                      <strong>{{ formatNumber(m.downloads) }}</strong>
                      <span>Downloads</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="text-muted">暂无数据</div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { getOpennessQuadrant, getOpennessQuadrantAnalysis } from '../../api/stats'
import { formatNumber } from '../../composables/useFormatNumber'
import { countryCode, countryCodeUpper } from '../../composables/useCountryFlag'
import { useLocale } from '../../composables/useLocale'
import BubbleChart from '../../components/OpennessBubbleChart.vue'

const QUADRANT_COLORS = {
  '高完整-高开放': '#10B981',
  '高完整-低开放': '#6366F1',
  '低完整-高开放': '#F59E0B',
  '低完整-低开放': '#9CA3AF',
}

const metric = ref('likes')
const sortKey = ref('likes')
const sortDir = ref('desc')
const loading = ref(true)
const bubbleData = ref([])
const quadrants = ref([])
const searchQuery = ref('')
const activeModelId = ref('')
const { t } = useLocale()

const searchResults = computed(() => {
  if (!searchQuery.value) return []
  const keyword = searchQuery.value.toLowerCase()
  return bubbleData.value
    .filter((item) => {
      const name = String(item.display_name || '').toLowerCase()
      const org = String(item.story_org || item.org_name || '').toLowerCase()
      return name.includes(keyword) || org.includes(keyword)
    })
    .slice(0, 6)
})

const QUADRANT_ORDER = ['高完整-低开放', '高完整-高开放', '低完整-低开放', '低完整-高开放']
const quadrantLabel = (name) => ({
  '高完整-低开放': t('Low Openness × High Completeness', '低开放 × 高完整性'),
  '高完整-高开放': t('High Openness × High Completeness', '高开放 × 高完整性'),
  '低完整-低开放': t('Low Openness × Low Completeness', '低开放 × 低完整性'),
  '低完整-高开放': t('High Openness × Low Completeness', '高开放 × 低完整性'),
}[name] || name)

const orderedQuadrants = computed(() => {
  const byName = new Map(quadrants.value.map((q) => [q.name, q]))
  return QUADRANT_ORDER
    .map((name) => byName.get(name) || { name, color: QUADRANT_COLORS[name], models: [] })
    .map((q) => ({ ...q, label: quadrantLabel(q.name) }))
})

const sortLabel = computed(() => {
  if (sortKey.value === 'downloads') return 'Downloads'
  if (sortKey.value === 'model') return t('Model', '模型')
  return 'Likes'
})

function toggleSort(key) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = key === 'model' ? 'asc' : 'desc'
  }
}

function sortIcon(key) {
  if (sortKey.value !== key) return '↕'
  return sortDir.value === 'asc' ? '↑' : '↓'
}

function sortValue(row, key) {
  if (key === 'downloads') return Number(row.downloads || 0)
  if (key === 'likes') return Number(row.likes || 0)
  return String(row.model || row.name || '').toLowerCase()
}

function sortedQuadrantModels(models = []) {
  const dir = sortDir.value === 'asc' ? 1 : -1
  return [...models].sort((a, b) => {
    const va = sortValue(a, sortKey.value)
    const vb = sortValue(b, sortKey.value)
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
    return String(va).localeCompare(String(vb)) * dir
  })
}

async function loadData() {
  loading.value = true
  try {
    const [bubble, analysis] = await Promise.all([
      getOpennessQuadrant(),
      getOpennessQuadrantAnalysis({ metric: metric.value === 'downloads' ? 'downloads_all_time' : metric.value }),
    ])
    bubbleData.value = bubble || []
    const raw = analysis.quadrants || analysis || []
    quadrants.value = raw.map((q) => ({
      ...q,
      color: QUADRANT_COLORS[q.name] || '#9CA3AF',
      models: (q.top_models || []).map((m) => ({
        ...m,
        model: m.model_name || m.model,
        org: m.org_name || m.org,
        downloads: m.downloads_all_time || m.downloads || 0,
        likes: m.likes || 0,
        country: m.country || '',
        region: m.region || '',
        task_category: m.task_category || '',
      })),
    }))
  } catch {
    // ignore
  }
  loading.value = false
}

function selectModel(item) {
  activeModelId.value = item.model_id
  searchQuery.value = item.display_name || ''
}

function clearSearch() {
  searchQuery.value = ''
  activeModelId.value = ''
}

onMounted(loadData)
watch(metric, loadData)
watch(searchQuery, (value) => {
  if (!value) {
    activeModelId.value = ''
    return
  }
  const exact = bubbleData.value.find(
    (item) => String(item.display_name || '').toLowerCase() === value.toLowerCase()
  )
  if (exact) activeModelId.value = exact.model_id
})
</script>

<style scoped>
.quadrant-tab { animation: fadeIn 0.35s var(--ease) both; }
.loading-state {
  text-align: center; padding: 60px 0;
  color: var(--text-tertiary); font-size: 15px;
}
.toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.metric-toggle {
  display: flex;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--bg-secondary);
}
.toggle-btn {
  padding: 8px 18px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s var(--ease);
}
.toggle-btn.active {
  background: var(--text);
  color: var(--text-inverse);
}
.toggle-btn:hover:not(.active) { background: var(--bg-tertiary); }
.search-wrap {
  position: relative;
  width: 360px;
  max-width: 100%;
}
.search-input {
  width: 100%;
  padding-right: 84px;
}
.clear-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.search-results {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 8;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: rgba(255, 253, 248, 0.98);
  box-shadow: var(--shadow-md);
}
.search-result {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  text-align: left;
}
.search-result:hover {
  border-color: var(--border);
  background: var(--surface-hover);
}
.search-result strong {
  font-size: 13px;
  color: var(--text);
}
.search-result span {
  font-size: 12px;
  color: var(--text-tertiary);
}
.quadrant-matrix {
  padding: 0;
  overflow: hidden;
  margin-top: 24px;
}
.matrix-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 24px 18px;
  border-bottom: 1px solid var(--border);
  background: linear-gradient(180deg, rgba(255, 253, 248, 0.94), rgba(250, 247, 241, 0.72));
}
.matrix-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: var(--text);
}
.matrix-desc {
  margin: 6px 0 0;
  color: var(--text-tertiary);
  font-size: 13px;
}
.matrix-metric {
  flex-shrink: 0;
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 6px 12px;
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 800;
}
.matrix-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.quadrant-section {
  min-width: 0;
  padding: 18px 20px 20px;
}
.quadrant-section:nth-child(odd) { border-right: 1px solid var(--border); }
.quadrant-section:nth-child(-n + 2) { border-bottom: 1px solid var(--border); }
.quadrant-table-scroll {
  max-height: 360px;
  overflow-y: auto;
  overflow-x: hidden;
  border: 1px solid var(--border-light);
  border-radius: 8px;
}
.quadrant-table-scroll :deep(thead) {
  position: sticky; top: 0; z-index: 2;
}
.quadrant-table-scroll :deep(thead th) {
  background: var(--surface);
  box-shadow: 0 1px 0 var(--border-light);
}
.quadrant-table {
  table-layout: fixed;
}
.rank-col { width: 42px; }
.rank-cell {
  color: var(--text-tertiary);
  font-weight: 800;
  vertical-align: top;
}
.metric-col {
  width: 112px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.sortable-th {
  cursor: pointer;
  user-select: none;
}
.sortable-th:hover {
  color: var(--primary);
}
.sort-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
}
.sort-label--right {
  justify-content: flex-end;
  width: 100%;
}
.sort-icon {
  display: inline-block;
  min-width: 12px;
  color: var(--text-tertiary);
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
  text-align: center;
}
.model-cell {
  min-width: 0;
}
.model-topline {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.model-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text);
  font-weight: 800;
}
.model-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin-top: 6px;
  color: var(--text-tertiary);
  font-size: 12px;
}
.model-meta span:first-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.meta-separator {
  color: var(--border);
}
.task-badge {
  max-width: 128px;
  flex-shrink: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.metric-cell {
  vertical-align: bottom;
}
.metric-cell strong,
.metric-cell span {
  display: block;
}
.metric-cell strong {
  color: var(--text);
  font-size: 12px;
}
.metric-cell span {
  margin-top: 5px;
  color: var(--text-tertiary);
  font-size: 11px;
  font-weight: 700;
}
.qs-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.qs-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; }
.qs-name { font-size: 14px; font-weight: 700; color: var(--text); }
.qs-count { font-size: 12px; color: var(--text-tertiary); margin-left: auto; }
.model-active { background: rgba(204, 120, 92, 0.12); }
.model-flag { font-size: 14px; margin-right: 6px; vertical-align: middle; }
.badge-gray { background: var(--bg-tertiary); color: var(--text-secondary); }
.text-muted { color: var(--text-tertiary); font-size: 13px; }
@media (max-width: 640px) {
  .search-wrap { width: 100%; }
  .matrix-header {
    flex-direction: column;
    padding: 18px;
  }
  .matrix-grid { grid-template-columns: 1fr; }
  .quadrant-section,
  .quadrant-section:nth-child(odd),
  .quadrant-section:nth-child(-n + 2) {
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
  .quadrant-section:last-child { border-bottom: 0; }
}
</style>
