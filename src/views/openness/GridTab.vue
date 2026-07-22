<template>
  <div class="grid-tab">
    <!-- Legend -->
    <div class="legend-bar">
      <span class="legend-item"><span class="indicator-icon icon-complete">✓</span> 完整提供 (Complete)</span>
      <span class="legend-item"><span class="indicator-icon icon-partial">~</span> 部分提供 (Partial)</span>
      <span class="legend-item"><span class="indicator-icon icon-missing">✗</span> 未提供 (Missing)</span>
    </div>

    <!-- Filters -->
    <div class="filters-bar">
      <input
        v-model="filters.search"
        type="text"
        placeholder="搜索模型或组织..."
        class="search-input"
        @input="debouncedFetch"
      />
      <div class="filter-select-wrap">
        <FilterSelect v-model="filters.region" :options="regionOptions" @change="resetAndFetch" />
      </div>
      <div class="filter-select-wrap">
        <FilterSelect v-model="filters.task_type" :options="taskTypeOptions" @change="resetAndFetch" />
      </div>
      <div class="filter-select-wrap">
        <FilterSelect v-model="filters.org_type" :options="orgTypeOptions" @change="resetAndFetch" />
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="loading">加载中...</div>

    <!-- Grid Table -->
    <div v-else-if="data.rows && data.rows.length" class="grid-container">
      <div class="grid-table-wrapper">
        <table class="grid-table">
          <thead>
            <!-- Row 1: group headers -->
            <tr class="group-header-row">
              <th class="col-model sticky-col" rowspan="2">
                <div class="th-inner">模型</div>
              </th>
              <th class="col-grade" rowspan="2">
                <div class="th-inner">等级</div>
              </th>
              <th :colspan="l1Cols.length" class="group-l1">L1 开放部署级</th>
              <th :colspan="l2Cols.length" class="group-l2">L2 模型理解级</th>
              <th :colspan="l3Cols.length" class="group-l3">L3 训练公开级</th>
              <th :colspan="l4Cols.length" class="group-l4">L4 模型验证级</th>
              <th :colspan="l5Cols.length" class="group-l5">L5 全链开源级</th>
              <th :colspan="oCols.length" class="group-o">O 许可证</th>
            </tr>
            <!-- Row 2: individual indicator names -->
            <tr class="indicator-header-row">
              <th v-for="col in l1Cols" :key="col" class="col-indicator group-l1-cell" :title="getColTitle(col)">
                <div class="indicator-header-text">{{ getColLabel(col) }}</div>
              </th>
              <th v-for="col in l2Cols" :key="col" class="col-indicator group-l2-cell" :title="getColTitle(col)">
                <div class="indicator-header-text">{{ getColLabel(col) }}</div>
              </th>
              <th v-for="col in l3Cols" :key="col" class="col-indicator group-l3-cell" :title="getColTitle(col)">
                <div class="indicator-header-text">{{ getColLabel(col) }}</div>
              </th>
              <th v-for="col in l4Cols" :key="col" class="col-indicator group-l4-cell" :title="getColTitle(col)">
                <div class="indicator-header-text">{{ getColLabel(col) }}</div>
              </th>
              <th v-for="col in l5Cols" :key="col" class="col-indicator group-l5-cell" :title="getColTitle(col)">
                <div class="indicator-header-text">{{ getColLabel(col) }}</div>
              </th>
              <th v-for="col in oCols" :key="col" class="col-indicator group-o-cell" :title="getColTitle(col)">
                <div class="indicator-header-text">{{ getColLabel(col) }}</div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in data.rows" :key="row.model_id" class="model-row">
              <td class="col-model sticky-col clickable-cell" @click="onModelClick(row)">
                <div class="model-cell">
                  <div class="model-name">{{ row.display_name }}</div>
                  <div class="model-meta">
                    by <strong>{{ row.organization_display }}</strong>
                  </div>
                </div>
              </td>
              <td class="col-grade">
                <span class="grade-badge" :class="gradeClass(row.strict_final_grade)">
                  {{ row.strict_final_grade }}
                </span>
              </td>
              <!-- All indicators -->
              <td v-for="col in allCols" :key="col" class="col-indicator"
                  :class="getGroupCellClass(col)">
                <div class="indicator-wrapper"
                     @mouseenter="showTooltip($event, row, col)"
                     @mouseleave="hideTooltip">
                  <span class="indicator-icon" :class="getIconClass(row.indicators[col])">
                    {{ getIconSymbol(row.indicators[col]) }}
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Tooltip -->
      <div v-if="tooltip.visible" class="evidence-tooltip" :style="tooltip.style">
        <div class="tooltip-header">
          <span class="tooltip-col-name">{{ tooltip.colLabel }}</span>
          <span class="indicator-icon tooltip-status-icon" :class="getIconClass(tooltip.status)">
            {{ getIconSymbol(tooltip.status) }}
          </span>
          <span class="tooltip-status-text">{{ statusLabel(tooltip.status) }}</span>
          <span v-if="tooltip.rawValue" class="tooltip-raw">({{ tooltip.rawValue }})</span>
        </div>
        <div v-if="tooltip.explanation" class="tooltip-explanation">{{ tooltip.explanation }}</div>
        <div v-if="tooltip.urls.length" class="tooltip-urls">
          <div class="tooltip-urls-title">证据链接:</div>
          <a v-for="(url, i) in tooltip.urls" :key="i" :href="url" target="_blank" rel="noopener" class="tooltip-url">
            {{ truncateUrl(url) }}
          </a>
        </div>
        <div v-if="!tooltip.explanation && !tooltip.urls.length" class="tooltip-empty">暂无证据信息</div>
      </div>

      <!-- Pagination -->
      <div class="pagination">
        <PaginationBar
          :current-page="data.page || 1"
          :total-pages="data.total_pages || 1"
          @change="goToPage"
        />
        <button @click="prevPage" :disabled="data.page <= 1" class="page-btn">&laquo; 上一页</button>
        <span class="page-info">第 {{ data.page }} / {{ data.total_pages }} 页 (共 {{ data.total }} 条)</span>
        <button @click="nextPage" :disabled="data.page >= data.total_pages" class="page-btn">下一页 &raquo;</button>
        <div class="filter-select-wrap filter-select-wrap--compact">
          <FilterSelect v-model="filters.page_size" :options="pageSizeOptions" @change="resetAndFetch" />
        </div>
      </div>
    </div>

    <div v-else class="empty">暂无数据</div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { getOpennessGrid } from '../../api/stats'
import PaginationBar from '../../components/PaginationBar.vue'
import FilterSelect from '../../components/FilterSelect.vue'
import { buildRepoDetailRoute } from '../../utils/repoRoute'

const router = useRouter()
const loading = ref(true)
const data = ref({})
const filterOptions = ref({ regions: [], task_types: [], org_types: [] })

const regionOptions = computed(() => [{ label: '全部区域', value: '' }, ...(filterOptions.value.regions || []).map(item => ({ label: item, value: item }))])
const taskTypeOptions = computed(() => [{ label: '全部任务', value: '' }, ...(filterOptions.value.task_types || []).map(item => ({ label: item, value: item }))])
const orgTypeOptions = computed(() => [{ label: '全部组织', value: '' }, ...(filterOptions.value.org_types || []).map(item => ({ label: item, value: item }))])
const pageSizeOptions = [
  { label: '20条/页', value: 20 },
  { label: '50条/页', value: 50 },
  { label: '100条/页', value: 100 },
]

const filters = reactive({
  search: '',
  region: '',
  task_type: '',
  org_type: '',
  page: 1,
  page_size: 20,
  sort: 'likes',
  sort_dir: 'desc',
})

const indicatorCols = computed(() => data.value.indicator_columns || [])
const oColsList = computed(() => data.value.o_columns || [])
const l1Cols = computed(() => indicatorCols.value.filter(c => c.startsWith('L1_')))
const l2Cols = computed(() => indicatorCols.value.filter(c => c.startsWith('L2_')))
const l3Cols = computed(() => indicatorCols.value.filter(c => c.startsWith('L3_')))
const l4Cols = computed(() => indicatorCols.value.filter(c => c.startsWith('L4_')))
const l5Cols = computed(() => indicatorCols.value.filter(c => c.startsWith('L5_')))
const oCols = computed(() => oColsList.value)
const allCols = computed(() => [
  ...l1Cols.value, ...l2Cols.value, ...l3Cols.value,
  ...l4Cols.value, ...l5Cols.value, ...oCols.value,
])

const LABEL_MAP = {
  L1_weights: '模型权重',
  L1_config: '模型配置文件',
  L1_tokenizer: '分词器文件',
  L1_infer_code: '推理脚本',
  L1_infer_env: '推理环境说明',
  L2_principle: '模型实现原理说明',
  L2_training: '训练过程说明',
  L2_test_results: '测试结果',
  L3_train_code: '训练代码',
  L3_train_data: '训练数据',
  L3_train_env: '训练环境说明',
  L4_eval_code: '测试代码',
  L4_eval_data: '测试数据',
  L4_eval_env: '测试环境说明',
  L4_no_overlap: '无重叠声明',
  L5_data_prep: '数据预处理脚本',
  L5_data_clean: '数据清洗脚本',
  L5_raw_data: '原始数据说明',
  L5_reproduce: '复现指导',
  model_license_grade: '模型许可证',
  code_license_qualification: '代码许可证',
  data_license_qualification: '数据许可证',
}

const TITLE_MAP = {
  L1_weights: '模型权重 (Model Weights)',
  L1_config: '模型配置文件 (Config)',
  L1_tokenizer: '分词器文件 (Tokenizer)',
  L1_infer_code: '推理脚本 (Inference Code)',
  L1_infer_env: '推理环境说明 (Inference Env)',
  L2_principle: '模型实现原理说明 (Method Description)',
  L2_training: '训练过程说明 (Training Process)',
  L2_test_results: '测试结果 (Test Results)',
  L3_train_code: '训练代码 (Training Code)',
  L3_train_data: '训练数据 (Training Data)',
  L3_train_env: '训练环境说明 (Training Env)',
  L4_eval_code: '测试代码 (Eval Code)',
  L4_eval_data: '测试数据 (Eval Data)',
  L4_eval_env: '测试环境说明 (Eval Env)',
  L4_no_overlap: '无重叠声明 (No Overlap)',
  L5_data_prep: '数据预处理脚本 (Data Preprocessing)',
  L5_data_clean: '数据清洗脚本 (Data Cleaning)',
  L5_raw_data: '原始数据说明 (Raw Data)',
  L5_reproduce: '复现指导 (Reproduction)',
  model_license_grade: '模型许可证等级 (Model License Grade)',
  code_license_qualification: '代码许可证资质 (Code License)',
  data_license_qualification: '数据许可证资质 (Data License)',
}

function getColLabel(col) {
  return LABEL_MAP[col] || col
}

function getColTitle(col) {
  return TITLE_MAP[col] || col
}

function getIconSymbol(status) {
  if (status === 'complete') return '✓'
  if (status === 'partial') return '~'
  return '✗'
}

function getIconClass(status) {
  if (status === 'complete') return 'icon-complete'
  if (status === 'partial') return 'icon-partial'
  return 'icon-missing'
}

function statusLabel(status) {
  if (status === 'complete') return '完整提供'
  if (status === 'partial') return '部分提供'
  return '未提供'
}

function getGroupCellClass(col) {
  if (col.startsWith('L1_')) return 'group-l1-cell'
  if (col.startsWith('L2_')) return 'group-l2-cell'
  if (col.startsWith('L3_')) return 'group-l3-cell'
  if (col.startsWith('L4_')) return 'group-l4-cell'
  if (col.startsWith('L5_')) return 'group-l5-cell'
  return 'group-o-cell'
}

function gradeClass(grade) {
  if (!grade) return ''
  if (grade.includes('L5') || grade.includes('L4')) return 'grade-high'
  if (grade.includes('L3')) return 'grade-mid'
  return 'grade-low'
}

// --- Tooltip ---
const tooltip = reactive({
  visible: false,
  style: {},
  colLabel: '',
  status: '',
  rawValue: '',
  explanation: '',
  urls: [],
})

function parseUrls(urlStr) {
  if (!urlStr) return []
  try {
    const parsed = JSON.parse(urlStr)
    if (Array.isArray(parsed)) return parsed.filter(u => u)
  } catch {
    // fallback: split by comma
  }
  return urlStr.split(',').map(u => u.trim()).filter(u => u && u.startsWith('http'))
}

function truncateUrl(url) {
  if (url.length <= 80) return url
  return url.slice(0, 77) + '...'
}

function showTooltip(event, row, col) {
  const ev = row.evidence?.[col]
  tooltip.colLabel = getColLabel(col)
  tooltip.status = row.indicators[col]
  tooltip.rawValue = ev?.raw_value || ''
  tooltip.explanation = ev?.explanation || ''
  tooltip.urls = parseUrls(ev?.urls)

  const rect = event.target.getBoundingClientRect()
  const gridRect = event.target.closest('.grid-container').getBoundingClientRect()
  let left = rect.left - gridRect.left + rect.width / 2
  let top = rect.bottom - gridRect.top + 8

  // Prevent overflow right
  if (left + 180 > gridRect.width) {
    left = gridRect.width - 200
  }
  if (left < 10) left = 10

  tooltip.style = {
    left: left + 'px',
    top: top + 'px',
  }
  tooltip.visible = true
}

function hideTooltip() {
  tooltip.visible = false
}

// --- Row click handler ---
function onModelClick(row) {
  const location = buildRepoDetailRoute('models', row.model_id)
  if (location) router.push(location)
}

// --- Data fetching ---
let debounceTimer = null
function debouncedFetch() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    filters.page = 1
    fetchData()
  }, 400)
}

function resetAndFetch() {
  filters.page = 1
  fetchData()
}

async function fetchData() {
  loading.value = true
  try {
    const params = {
      search: filters.search,
      region: filters.region,
      task_type: filters.task_type,
      org_type: filters.org_type,
      page: filters.page,
      page_size: filters.page_size,
      sort: filters.sort,
      sort_dir: filters.sort_dir,
    }
    const res = await getOpennessGrid(params)
    data.value = res
    if (res.filters) {
      filterOptions.value = res.filters
    }
  } catch (err) {
    console.error('Failed to fetch grid data:', err)
  } finally {
    loading.value = false
  }
}

function prevPage() {
  if (filters.page > 1) {
    filters.page--
    fetchData()
  }
}

function nextPage() {
  if (filters.page < data.value.total_pages) {
    filters.page++
    fetchData()
  }
}

function goToPage(nextPageNumber) {
  if (nextPageNumber === filters.page || nextPageNumber < 1 || nextPageNumber > (data.value.total_pages || 1)) return
  filters.page = nextPageNumber
  fetchData()
}

onMounted(() => {
  fetchData()
})

onBeforeUnmount(() => {
  clearTimeout(debounceTimer)
})
</script>

<style scoped>
.grid-tab {
  animation: fadeIn 0.3s var(--ease);
}

/* Legend */
.legend-bar {
  display: flex;
  gap: 24px;
  margin-bottom: 16px;
  padding: 14px 20px;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  font-size: 14px;
  color: var(--text-secondary);
  align-items: center;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

/* Filters */
.filters-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 200px;
  min-height: 40px;
  padding: 9px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 14px;
  background: rgba(255, 253, 248, 0.92);
  color: var(--text);
  outline: none;
  transition: border-color 0.16s var(--ease), box-shadow 0.16s var(--ease);
}

.search-input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.14);
}

.filter-select-wrap {
  min-width: 160px;
}
.filter-select-wrap--compact {
  min-width: 132px;
}
:deep(.filter-select-wrap .og-filter-select) {
  width: 100%;
}
:deep(.filter-select-wrap .filter-select-trigger) {
  min-height: 40px;
  justify-content: space-between;
  border-radius: 8px;
  padding: 10px 14px;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-secondary);
}

.empty {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-tertiary);
}

/* Grid Container */
.grid-container {
  position: relative;
  background: var(--surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  overflow: hidden;
  border: 1px solid var(--border);
}

.grid-table-wrapper {
  overflow: auto;
  max-width: 100%;
  max-height: min(72vh, 780px);
  min-height: 520px;
}

.grid-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

/* Dark Header */
.grid-table thead {
  background: #1a2332;
  color: #e2e8f0;
}

.group-header-row th {
  position: sticky;
  top: 0;
  z-index: 18;
  padding: 13px 10px;
  font-weight: 700;
  font-size: 13px;
  text-align: center;
  border-bottom: 2px solid rgba(255,255,255,0.15);
  border-right: 1px solid rgba(255,255,255,0.08);
  letter-spacing: 0.5px;
}

.group-header-row th:last-child {
  border-right: none;
}

.indicator-header-row th {
  position: sticky;
  top: 45px;
  z-index: 17;
  padding: 0;
  border-right: 1px solid rgba(255,255,255,0.06);
  vertical-align: bottom;
  height: 142px;
}

.indicator-header-row th:last-child {
  border-right: none;
}

.indicator-header-text {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  transform: rotate(180deg);
  font-size: 12px;
  font-weight: 500;
  padding: 10px 5px;
  white-space: nowrap;
  display: inline-block;
}

/* Group colors — subtle alternating tints */
.group-l1 { background: rgba(59,130,246,0.15); }
.group-l2 { background: rgba(16,185,129,0.15); }
.group-l3 { background: rgba(139,92,246,0.15); }
.group-l4 { background: rgba(245,158,11,0.15); }
.group-l5 { background: rgba(236,72,153,0.15); }
.group-o  { background: rgba(20,184,166,0.15); }

.group-l1-cell { background: rgba(59,130,246,0.04); }
.group-l2-cell { background: rgba(16,185,129,0.04); }
.group-l3-cell { background: rgba(139,92,246,0.04); }
.group-l4-cell { background: rgba(245,158,11,0.04); }
.group-l5-cell { background: rgba(236,72,153,0.04); }
.group-o-cell  { background: rgba(20,184,166,0.04); }

thead .group-l1-cell { background: rgba(59,130,246,0.12); }
thead .group-l2-cell { background: rgba(16,185,129,0.12); }
thead .group-l3-cell { background: rgba(139,92,246,0.12); }
thead .group-l4-cell { background: rgba(245,158,11,0.12); }
thead .group-l5-cell { background: rgba(236,72,153,0.12); }
thead .group-o-cell  { background: rgba(20,184,166,0.12); }

/* Sticky model column */
.col-model {
  min-width: 300px;
  max-width: 360px;
  text-align: left !important;
  padding-left: 20px !important;
}

.col-model.sticky-col {
  position: sticky;
  left: 0;
  z-index: 11;
}

thead .col-model.sticky-col {
  background: #1a2332;
  z-index: 22;
}

tbody .col-model.sticky-col {
  background: var(--surface);
  z-index: 13;
}

.model-row:hover .col-model.sticky-col {
  background: var(--bg-secondary);
}

.col-grade {
  min-width: 104px;
}

.col-indicator {
  width: 52px;
  min-width: 52px;
}

.th-inner {
  text-align: left;
  padding: 4px 0;
}

/* Table body */
.model-row {
  border-bottom: 1px solid var(--border-light);
  transition: background 0.12s;
}

.model-row:hover {
  background: var(--bg-secondary);
}

.clickable-cell {
  cursor: pointer;
}

.clickable-cell:hover .model-name {
  color: var(--primary);
  text-decoration: underline;
}

.grid-table td {
  padding: 17px 10px;
  text-align: center;
}

.model-cell {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.model-name {
  font-weight: 700;
  color: var(--text);
  font-size: 15px;
  line-height: 1.35;
}

.model-meta {
  font-size: 13px;
  color: var(--text-tertiary);
  line-height: 1.35;
}

.model-meta strong {
  color: var(--text-secondary);
  font-weight: 500;
}

/* Grade badge */
.grade-badge {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  font-family: 'SF Mono', 'Fira Code', monospace;
  letter-spacing: 0.5px;
}

.grade-high {
  background: #dcfce7;
  color: #166534;
}

.grade-mid {
  background: #dbeafe;
  color: #1e40af;
}

.grade-low {
  background: #f3f4f6;
  color: #6b7280;
}

/* Indicator icons */
.indicator-wrapper {
  display: inline-block;
  cursor: pointer;
}

.indicator-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-size: 15px;
  font-weight: 700;
  cursor: default;
  transition: transform 0.15s;
}

.indicator-wrapper:hover .indicator-icon {
  transform: scale(1.15);
}

.icon-complete {
  background: #3b82f6;
  color: #fff;
}

.icon-partial {
  background: #94a3b8;
  color: #fff;
}

.icon-missing {
  background: #ef4444;
  color: #fff;
}

/* Evidence Tooltip */
.evidence-tooltip {
  position: absolute;
  z-index: 100;
  background: #1e293b;
  color: #e2e8f0;
  border-radius: 10px;
  padding: 14px 16px;
  min-width: 320px;
  max-width: 460px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.3);
  font-size: 13px;
  line-height: 1.5;
  pointer-events: auto;
  transform: translateX(-50%);
}

.tooltip-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.tooltip-col-name {
  font-weight: 700;
  font-size: 14px;
}

.tooltip-status-icon {
  width: 20px;
  height: 20px;
  font-size: 11px;
}

.tooltip-status-text {
  font-size: 12px;
  color: #94a3b8;
}

.tooltip-raw {
  font-size: 12px;
  color: #64748b;
  margin-left: auto;
}

.tooltip-explanation {
  margin-bottom: 8px;
  color: #cbd5e1;
  font-size: 12px;
  line-height: 1.6;
}

.tooltip-urls {
  margin-top: 6px;
}

.tooltip-urls-title {
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 4px;
  font-weight: 600;
}

.tooltip-url {
  display: block;
  color: #60a5fa;
  font-size: 11px;
  text-decoration: none;
  padding: 2px 0;
  word-break: break-all;
  transition: color 0.15s;
}

.tooltip-url:hover {
  color: #93bbfc;
  text-decoration: underline;
}

.tooltip-empty {
  color: #64748b;
  font-size: 12px;
  font-style: italic;
}

/* Pagination */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 20px;
  border-top: 1px solid var(--border-light);
}
.pagination > .page-btn,
.pagination > .page-info {
  display: none;
}

.page-btn {
  padding: 8px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.page-btn:hover:not(:disabled) {
  background: var(--bg-secondary);
  border-color: var(--blue);
}

.page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-info {
  font-size: 14px;
  color: var(--text-secondary);
}


@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 768px) {
  .legend-bar { flex-wrap: wrap; gap: 12px; }
  .filters-bar { flex-direction: column; }
  .search-input { min-width: 100%; }
  .col-model { min-width: 180px; }
  .grid-table-wrapper {
    max-height: 68vh;
    min-height: 460px;
  }
}
</style>
