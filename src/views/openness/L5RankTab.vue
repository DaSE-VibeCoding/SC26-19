<template>
  <div class="l5rank-tab">
    <!-- Filter Bar (top) -->
    <div class="filter-bar card">
      <div class="fb-row">
        <div class="fb-group">
          <span class="fb-label">评分口径</span>
          <div class="fs-toggle-group">
            <button class="fs-btn" :class="{ active: mode === 'strict' }" @click="mode = 'strict'">Strict</button>
            <button class="fs-btn" :class="{ active: mode === 'lenient' }" @click="mode = 'lenient'">Lenient</button>
          </div>
        </div>
        <div class="fb-group">
          <span class="fb-label">区域</span>
          <div class="fb-select-wrap">
            <FilterSelect v-model="region" :options="regionOptions" />
          </div>
        </div>
        <div class="fb-group">
          <span class="fb-label">任务类型</span>
          <div class="fb-select-wrap">
            <FilterSelect v-model="taskType" :options="taskTypeOptions" />
          </div>
        </div>
        <div class="fb-group">
          <span class="fb-label">组织类型</span>
          <div class="fb-select-wrap">
            <FilterSelect v-model="orgType" :options="orgTypeOptions" />
          </div>
        </div>
        <div class="fb-group">
          <span class="fb-label">排序</span>
          <div class="fb-select-wrap">
            <FilterSelect v-model="sortField" :options="sortFieldOptions" />
          </div>
          <div class="fs-toggle-group fs-toggle-group--small">
            <button class="fs-btn" :class="{ active: sortDir === 'desc' }" @click="sortDir = 'desc'">Desc</button>
            <button class="fs-btn" :class="{ active: sortDir === 'asc' }" @click="sortDir = 'asc'">Asc</button>
          </div>
        </div>
      </div>
      <div class="fb-row">
        <div class="fb-group">
          <span class="fb-label">Completeness</span>
          <div class="fs-chip-group">
            <button
              v-for="level in filterOptions.l_levels"
              :key="level"
              class="fs-chip"
              :class="{ active: selectedLLevels.includes(level) }"
              @click="toggleChip('l', level)"
            >
              {{ level }}
            </button>
          </div>
        </div>
        <div class="fb-group">
          <span class="fb-label">Openness</span>
          <div class="fs-chip-group">
            <button
              v-for="level in filterOptions.o_levels"
              :key="level"
              class="fs-chip"
              :class="{ active: selectedOLevels.includes(level) }"
              @click="toggleChip('o', level)"
            >
              {{ level }}
            </button>
          </div>
        </div>
        <div class="fb-group">
          <span class="fb-label">发布时间</span>
          <div class="fs-date-range">
            <label class="date-field">
              <span class="date-field-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <rect x="4" y="5" width="16" height="15" rx="3" stroke="currentColor" stroke-width="1.8"/>
                  <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
              </span>
              <input class="fb-input fb-input--date" v-model="dateFrom" type="date" />
            </label>
            <span class="fs-date-sep">to</span>
            <label class="date-field">
              <span class="date-field-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <rect x="4" y="5" width="16" height="15" rx="3" stroke="currentColor" stroke-width="1.8"/>
                  <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
              </span>
              <input class="fb-input fb-input--date" v-model="dateTo" type="date" />
            </label>
          </div>
        </div>
      </div>
    </div>

    <div class="l5rank-layout">
      <div class="l5rank-main">
        <div v-if="loading" class="loading-state">加载中...</div>
        <template v-else-if="rows.length">
          <div class="card" style="padding:24px">
            <div class="section-title section-title--with-meta">
              <span>🏆 排行榜</span>
              <div class="section-title-right">
                <div v-if="viewMode === 'grid'" class="legend">
                  <span class="legend-item"><span class="indicator-icon icon-complete"></span>完整提供</span>
                  <span class="legend-item"><span class="indicator-icon icon-partial"></span>部分提供</span>
                  <span class="legend-item"><span class="indicator-icon icon-missing"></span>未提供</span>
                </div>
                <button class="view-toggle-btn" @click="toggleViewMode">
                  <template v-if="viewMode === 'rank'">📋 详细评分</template>
                  <template v-else>📊 排行数据</template>
                </button>
              </div>
            </div>

            <!-- ===== Unified Table ===== -->
            <div class="grid-view-wrapper">
              <div v-if="viewMode === 'grid' && gridLoading" class="loading-state">加载评分数据中...</div>
              <template v-else>
                <div class="grid-table-wrapper">
                  <table class="grid-table">
                    <thead>
                      <tr class="group-header-row">
                        <th class="col-rank" rowspan="3">#</th>
                        <th class="col-model" rowspan="3">模型</th>
                        <th class="col-grade" rowspan="3">等级</th>
                        <!-- Rank right columns -->
                        <th rowspan="3" :class="{ 'hide-col': viewMode !== 'rank' }">地区</th>
                        <th rowspan="3" :class="{ 'hide-col': viewMode !== 'rank' }">任务类型</th>
                        <th rowspan="3" :class="{ 'hide-col': viewMode !== 'rank' }">组织类型</th>
                        <th rowspan="3" :class="{ 'hide-col': viewMode !== 'rank' }">发布时间</th>
                        <th rowspan="3" class="col-num-u" :class="{ 'hide-col': viewMode !== 'rank' }">Likes</th>
                        <th rowspan="3" class="col-num-u" :class="{ 'hide-col': viewMode !== 'rank' }">Downloads</th>
                        <!-- Grid right group headers -->
                        <th :colspan="l1Cols.length" class="group-l1" :class="{ 'hide-col': viewMode !== 'grid' }">L1 开放部署级</th>
                        <th :colspan="l2Cols.length" class="group-l2" :class="{ 'hide-col': viewMode !== 'grid' }">L2 模型理解级</th>
                        <th :colspan="l3Cols.length" class="group-l3" :class="{ 'hide-col': viewMode !== 'grid' }">L3 训练公开级</th>
                        <th :colspan="l4Cols.length" class="group-l4" :class="{ 'hide-col': viewMode !== 'grid' }">L4 模型验证级</th>
                        <th :colspan="l5Cols.length" class="group-l5" :class="{ 'hide-col': viewMode !== 'grid' }">L5 全链开源级</th>
                        <th rowspan="3" class="group-o-model col-license" :class="{ 'hide-col': viewMode !== 'grid' }">模型许可证</th>
                        <th rowspan="3" class="group-o-code col-license" :class="{ 'hide-col': viewMode !== 'grid' }">代码许可证</th>
                        <th rowspan="3" class="group-o-data col-license" :class="{ 'hide-col': viewMode !== 'grid' }">数据许可证</th>
                      </tr>
                      <tr class="indicator-header-row">
                        <!-- Spacer keeps 2nd row height in rank mode -->
                        <th class="indicator-row-spacer" :class="{ 'hide-col': viewMode === 'grid' }"></th>
                        <!-- Grid indicator sub-headers -->
                        <th v-for="col in l1Cols" :key="col" class="col-indicator group-l1-cell" :class="{ 'hide-col': viewMode !== 'grid' }" :title="getColTitle(col)">
                          <div class="indicator-header-text">{{ getColLabel(col) }}</div>
                        </th>
                        <th v-for="col in l2Cols" :key="col" class="col-indicator group-l2-cell" :class="{ 'hide-col': viewMode !== 'grid' }" :title="getColTitle(col)">
                          <div class="indicator-header-text">{{ getColLabel(col) }}</div>
                        </th>
                        <th v-for="col in l3Cols" :key="col" class="col-indicator group-l3-cell" :class="{ 'hide-col': viewMode !== 'grid' }" :title="getColTitle(col)">
                          <div class="indicator-header-text">{{ getColLabel(col) }}</div>
                        </th>
                        <th v-for="col in l4Cols" :key="col" class="col-indicator group-l4-cell" :class="{ 'hide-col': viewMode !== 'grid' }" :title="getColTitle(col)">
                          <div class="indicator-header-text">{{ getColLabel(col) }}</div>
                        </th>
                        <th v-for="col in l5Cols" :key="col" class="col-indicator group-l5-cell" :class="{ 'hide-col': viewMode !== 'grid' }" :title="getColTitle(col)">
                          <div class="indicator-header-text">{{ getColLabel(col) }}</div>
                        </th>
                      </tr>
                      <tr class="header-row-3">
                        <!-- Spacer keeps 3rd row in rank mode -->
                        <th class="indicator-row-spacer" :class="{ 'hide-col': viewMode === 'grid' }"></th>
                        <!-- Empty 3rd row cells for grid mode -->
                        <th v-for="col in allIndicatorCols" :key="col" class="col-indicator" :class="[getGroupCellClass(col), { 'hide-col': viewMode !== 'grid' }]"></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(row, idx) in rows" :key="row.model || idx" class="model-row">
                        <td class="col-rank"><span class="rank-badge">{{ rankIcon(row.rank - 1) }}</span></td>
                        <td class="col-model clickable-cell" :title="row.model" @click="onModelClick(row)">
                          <div class="model-cell">
                            <span class="model-name-text">
                              <span v-if="countryCode(row.country)" class="fi model-flag" :class="'fi-' + countryCode(row.country)"></span>{{ row.model }}
                            </span>
                            <span v-if="row.org" class="model-org-text">{{ row.org }}</span>
                          </div>
                        </td>
                        <td class="col-grade"><span class="badge badge-purple">{{ row.grade }}</span></td>
                        <!-- Rank right columns -->
                        <td :class="{ 'hide-col': viewMode !== 'rank' }" style="white-space:nowrap">{{ countryCodeUpper(row.country) }}</td>
                        <td :class="{ 'hide-col': viewMode !== 'rank' }"><span v-if="row.task_category" class="badge badge-gray">{{ row.task_category }}</span></td>
                        <td :class="{ 'hide-col': viewMode !== 'rank' }"><span v-if="row.org_type" class="badge badge-gray">{{ row.org_type }}</span></td>
                        <td :class="{ 'hide-col': viewMode !== 'rank' }" class="date-cell">{{ formatDate(row.model_created_at) }}</td>
                        <td :class="{ 'hide-col': viewMode !== 'rank' }" class="col-num-u num-cell">{{ formatNumber(row.likes || 0) }}</td>
                        <td :class="{ 'hide-col': viewMode !== 'rank' }" class="col-num-u num-cell">{{ formatNumber(row.downloads || 0) }}</td>
                        <!-- Grid right columns -->
                        <td v-for="col in allGridCols" :key="col" class="col-indicator"
                            :class="[getGroupCellClass(col), { 'hide-col': viewMode !== 'grid' }]">
                          <template v-if="viewMode === 'grid' && getGridRow(row)">
                            <div class="indicator-wrapper"
                                 @mouseenter="showTooltip($event, getGridRow(row), col)"
                                 @mouseleave="hideTooltip">
                              <span class="indicator-icon" :class="getIconClass(getGridRow(row).indicators[col])">
                                {{ getIconSymbol(getGridRow(row).indicators[col]) }}
                              </span>
                            </div>
                          </template>
                          <span v-else-if="viewMode === 'grid'" class="indicator-icon icon-missing">—</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <!-- Tooltip -->
                <div v-if="tooltip.visible" class="evidence-tooltip" :style="tooltip.style">
                  <div class="tooltip-header">
                    <span class="tooltip-col-name">{{ tooltip.colLabel }}</span>
                    <span class="indicator-icon tooltip-status-icon" :class="getIconClass(tooltip.status)"></span>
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
              </template>
              <div v-if="viewMode === 'grid' && !gridLoading && !gridRows.length" class="empty-state">暂无评分数据</div>
            </div>

            <div class="pagination-bar">
              <PaginationBar
                :current-page="page"
                :total-pages="totalPages"
                @change="page = $event"
              />
            </div>
          </div>
        </template>
        <div v-else-if="!loading" class="empty-state">暂无数据</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onActivated, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { getOpennessL5Rank, getOpennessGrid } from '../../api/stats'
import { formatNumber } from '../../composables/useFormatNumber'
import { countryCode, countryCodeUpper } from '../../composables/useCountryFlag'
import PaginationBar from '../../components/PaginationBar.vue'
import FilterSelect from '../../components/FilterSelect.vue'
import { buildRepoDetailRoute } from '../../utils/repoRoute'

const router = useRouter()

const props = defineProps({
  filters: { type: Object, default: null },
})

// --- Shared filter state ---
const mode = ref('strict')
const region = ref('')
const taskType = ref('')
const orgType = ref('')
const selectedLLevels = ref([])
const selectedOLevels = ref([])
const dateFrom = ref('')
const dateTo = ref('')
const sortField = ref('likes')
const sortDir = ref('desc')
const pageSize = 20
const page = ref(1)
const total = ref(0)
const totalPages = ref(1)
const loading = ref(true)
const rows = ref([])
const filterOptions = ref({ regions: [], task_types: [], org_types: [], l_levels: [], o_levels: [] })

const regionOptions = computed(() => [{ label: '全部区域', value: '' }, ...(filterOptions.value.regions || []).map(item => ({ label: item, value: item }))])
const taskTypeOptions = computed(() => [{ label: '全部任务', value: '' }, ...(filterOptions.value.task_types || []).map(item => ({ label: item, value: item }))])
const orgTypeOptions = computed(() => [{ label: '全部组织', value: '' }, ...(filterOptions.value.org_types || []).map(item => ({ label: item, value: item }))])
const sortFieldOptions = [
  { label: 'Likes', value: 'likes' },
  { label: 'Downloads', value: 'downloads' },
  { label: '模型名称', value: 'model_name' },
  { label: '组织名称', value: 'org_name' },
  { label: '发布时间', value: 'model_created_at' },
]

// --- View mode ---
const viewMode = ref('rank') // 'rank' or 'grid'
const gridLoading = ref(false)
const gridRows = ref([])
const gridIndicatorCols = ref([])
const gridOCols = ref([])

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d)) return '—'
  return d.toISOString().slice(0, 10)
}

const RANK_ICONS = ['🥇', '🥈', '🥉']
function rankIcon(idx) {
  return idx < 3 ? RANK_ICONS[idx] : idx + 1
}

function toggleChip(group, value) {
  const target = group === 'l' ? selectedLLevels : selectedOLevels
  const idx = target.value.indexOf(value)
  if (idx >= 0) {
    target.value.splice(idx, 1)
  } else {
    target.value.push(value)
  }
}

// --- Grid columns ---
const l1Cols = computed(() => gridIndicatorCols.value.filter(c => c.startsWith('L1_')))
const l2Cols = computed(() => gridIndicatorCols.value.filter(c => c.startsWith('L2_')))
const l3Cols = computed(() => gridIndicatorCols.value.filter(c => c.startsWith('L3_')))
const l4Cols = computed(() => gridIndicatorCols.value.filter(c => c.startsWith('L4_')))
const l5Cols = computed(() => gridIndicatorCols.value.filter(c => c.startsWith('L5_')))
const oCols = computed(() => gridOCols.value)
const allGridCols = computed(() => [
  ...l1Cols.value, ...l2Cols.value, ...l3Cols.value,
  ...l4Cols.value, ...l5Cols.value, ...oCols.value,
])
const allIndicatorCols = computed(() => [
  ...l1Cols.value, ...l2Cols.value, ...l3Cols.value,
  ...l4Cols.value, ...l5Cols.value,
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

function getColLabel(col) { return LABEL_MAP[col] || col }
function getColTitle(col) { return TITLE_MAP[col] || col }
function getIconSymbol(status) {
  if (status === 'complete') return ''
  if (status === 'partial') return ''
  return ''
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
  if (col === 'model_license_grade') return 'group-o-model-cell'
  if (col === 'code_license_qualification') return 'group-o-code-cell'
  if (col === 'data_license_qualification') return 'group-o-data-cell'
  return 'group-o-cell'
}
// --- Grid data lookup by model name ---
const gridDataMap = computed(() => {
  const map = {}
  for (const r of gridRows.value) {
    const key = r.display_name || r.model_id || ''
    if (key) map[key] = r
  }
  return map
})

function getGridRow(rankRow) {
  return gridDataMap.value[rankRow.model] || null
}

function gradeClass(grade) {
  if (!grade) return 'badge-gray'
  if (grade.includes('L5') || grade.includes('L4')) return 'badge-green'
  if (grade.includes('L3')) return 'badge-blue'
  return 'badge-gray'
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
  } catch { /* fallback */ }
  return urlStr.split(',').map(u => u.trim()).filter(u => u && u.startsWith('http'))
}
function truncateUrl(url) {
  return url.length <= 80 ? url : url.slice(0, 77) + '...'
}

function showTooltip(event, row, col) {
  const ev = row.evidence?.[col]
  tooltip.colLabel = getColLabel(col)
  tooltip.status = row.indicators[col]
  tooltip.rawValue = ev?.raw_value || ''
  tooltip.explanation = ev?.explanation || ''
  tooltip.urls = parseUrls(ev?.urls)

  const rect = event.target.getBoundingClientRect()
  const wrapper = event.target.closest('.grid-view-wrapper')
  if (!wrapper) return
  const wrapperRect = wrapper.getBoundingClientRect()
  let left = rect.left - wrapperRect.left + rect.width / 2
  let top = rect.bottom - wrapperRect.top + 8
  if (left + 180 > wrapperRect.width) left = wrapperRect.width - 200
  if (left < 10) left = 10

  tooltip.style = { left: left + 'px', top: top + 'px' }
  tooltip.visible = true
}

function hideTooltip() {
  tooltip.visible = false
}

// --- Row click handler ---
function onModelClick(row) {
  const location = buildRepoDetailRoute('models', row.model)
  if (location) router.push(location)
}

// --- View toggle ---
function toggleViewMode() {
  const scrollY = window.scrollY
  if (viewMode.value === 'rank') {
    viewMode.value = 'grid'
    if (!gridRows.value.length) {
      loadGridData()
    }
  } else {
    viewMode.value = 'rank'
  }
  nextTick(() => {
    window.scrollTo(0, scrollY)
  })
}

// --- Sort field mapping (rank API uses 'downloads', grid API uses 'downloads_all_time') ---
function gridSortField() {
  if (sortField.value === 'downloads') return 'downloads_all_time'
  return sortField.value
}

// --- Data loading ---
async function loadData() {
  loading.value = true
  try {
    const res = await getOpennessL5Rank({
      mode: mode.value,
      region: region.value,
      task_type: taskType.value,
      org_type: orgType.value,
      l_levels: selectedLLevels.value.join(','),
      o_levels: selectedOLevels.value.join(','),
      date_from: dateFrom.value,
      date_to: dateTo.value,
      sort: sortField.value,
      sort_dir: sortDir.value,
      page: page.value,
      page_size: pageSize,
    })
    const filters = res.filters || { regions: [], task_types: [], org_types: [], l_levels: [], o_levels: [] }
    filterOptions.value = {
      ...filters,
      o_levels: [...new Set(['O1', 'O2', 'O3', 'O4', ...(filters.o_levels || [])])],
    }
    total.value = res.total || 0
    page.value = res.page || 1
    totalPages.value = res.total_pages || 1
    rows.value = (res.rows || res || []).map(r => ({
      ...r,
      model: r.model_name || r.model,
      org: r.org_name || r.org,
      grade: r.level_label || r.grade,
      country: r.country || '',
      task_category: r.task_category || '',
      org_type: r.org_type || '',
      model_created_at: r.model_created_at || '',
    }))
  } catch { /* empty */ }
  loading.value = false

  // Also refresh grid data if in grid mode
  if (viewMode.value === 'grid') {
    loadGridData()
  }
}

async function loadGridData() {
  gridLoading.value = true
  try {
    const sf = gridSortField()
    const res = await getOpennessGrid({
      mode: mode.value,
      region: region.value,
      task_type: taskType.value,
      org_type: orgType.value,
      l_levels: selectedLLevels.value.join(','),
      o_levels: selectedOLevels.value.join(','),
      date_from: dateFrom.value,
      date_to: dateTo.value,
      sort: ['likes', 'downloads_all_time', 'openness_num', 'strict_completeness_num'].includes(sf) ? sf : 'likes',
      sort_dir: sortDir.value,
      page: page.value,
      page_size: pageSize,
    })
    gridIndicatorCols.value = res.indicator_columns || []
    gridOCols.value = res.o_columns || []
    gridRows.value = res.rows || []
    // Sync pagination from grid response
    total.value = res.total || total.value
    totalPages.value = res.total_pages || totalPages.value
  } catch { /* empty */ }
  gridLoading.value = false
}


watch([mode, region, taskType, orgType, sortField, sortDir, dateFrom, dateTo], () => {
  page.value = 1
  loadData()
})

watch([selectedLLevels, selectedOLevels], () => {
  page.value = 1
  loadData()
}, { deep: true })

watch(page, loadData)

function applyFilters(f) {
  if (!f) return
  if (f.lLevels?.length) selectedLLevels.value = [...f.lLevels]
  if (f.oLevels?.length) selectedOLevels.value = [...f.oLevels]
  page.value = 1
  loadData()
}

watch(() => props.filters, applyFilters)
onActivated(() => applyFilters(props.filters))
onMounted(loadData)
</script>
<style scoped>
.l5rank-tab { animation: fadeIn 0.35s var(--ease) both; }

/* ===== Filter Bar (top) ===== */
.filter-bar {
  padding: 20px 24px;
  margin-bottom: 20px;
}
.fb-row {
  display: flex; flex-wrap: wrap; align-items: center; gap: 20px;
}
.fb-row + .fb-row { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-light); }
.fb-group {
  display: flex; align-items: center; gap: 8px;
}
.fb-label {
  font-size: 12px; font-weight: 700; color: var(--text-tertiary);
  white-space: nowrap; flex-shrink: 0;
}
.fb-select-wrap {
  min-width: 156px;
}
:deep(.fb-select-wrap .og-filter-select) {
  width: 100%;
}
:deep(.fb-select-wrap .filter-select-trigger) {
  min-height: 40px;
  justify-content: space-between;
  border-radius: 8px;
  padding: 10px 14px;
}
.fb-input {
  min-height: 40px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background-color: rgba(255, 253, 248, 0.92);
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  outline: none;
  transition: border-color 0.16s var(--ease), background-color 0.16s var(--ease), box-shadow 0.16s var(--ease);
}
.fb-input:focus {
  border-color: var(--primary);
  background-color: var(--surface);
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.14);
}
.fb-input::placeholder { color: var(--text-tertiary); }
.fs-toggle-group {
  display: flex; border-radius: 8px; overflow: hidden;
  border: 1px solid var(--border); background: var(--bg-secondary);
}
.fs-toggle-group--small { margin-left: 4px; }
.fs-toggle-group--small .fs-btn { padding: 6px 12px; }
.fs-btn {
  padding: 8px 14px; border: none; background: transparent;
  color: var(--text-tertiary); font-size: 13px; font-weight: 600;
  cursor: pointer; transition: all 0.15s var(--ease);
}
.fs-btn.active { background: var(--surface-card); color: var(--text); }
.fs-btn:hover:not(.active) { color: var(--text-secondary); }
.fs-chip-group { display: flex; flex-wrap: wrap; gap: 6px; }
.fs-chip {
  padding: 5px 12px; border-radius: 999px; border: 1px solid var(--border);
  background: transparent; color: var(--text-tertiary);
  font-size: 12px; font-weight: 700; cursor: pointer; transition: all 0.15s var(--ease);
}
.fs-chip.active {
  background: var(--surface-card); color: var(--text); border-color: var(--surface-card);
}
.fs-chip:hover:not(.active) { border-color: var(--primary); color: var(--primary-active); }
.fs-date-range {
  display: flex;
  align-items: center;
  gap: 8px;
}
.date-field {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.date-field-icon {
  position: absolute;
  left: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--primary-active);
  pointer-events: none;
  z-index: 1;
}
.date-field-icon svg {
  width: 15px;
  height: 15px;
}
.fb-input--date {
  width: 148px;
  min-height: 40px;
  padding: 0 12px 0 34px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: rgba(255, 253, 248, 0.92);
  box-shadow: 0 1px 0 rgba(20, 20, 19, 0.04);
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  outline: none;
  transition: border-color 0.16s var(--ease), background-color 0.16s var(--ease), box-shadow 0.16s var(--ease);
}
.fb-input--date:hover {
  border-color: color-mix(in srgb, var(--primary) 38%, var(--border));
}
.fb-input--date:focus {
  border-color: var(--primary);
  background-color: var(--surface);
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.14);
}
.fs-date-sep {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-tertiary);
  flex-shrink: 0;
}
/* ===== Main layout ===== */
.l5rank-layout { display: flex; gap: 20px; align-items: flex-start; }
.l5rank-main { flex: 1; min-width: 0; }
.loading-state, .empty-state {
  text-align: center; padding: 60px 0;
  color: var(--text-tertiary); font-size: 15px;
}
.cell-ellipsis {
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.rank-badge {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; font-size: 14px;
}
.model-flag { font-size: 14px; margin-right: 6px; vertical-align: middle; }
.date-cell { font-size: 12px; color: var(--text-secondary); white-space: nowrap; }
.num-cell { font-family: inherit; font-variant-numeric: proportional-nums; text-align: center; font-size: 14px; font-weight: 500; white-space: nowrap; }
.badge-gray { background: var(--bg-tertiary); color: var(--text-secondary); }
.badge-green { background: #dcfce7; color: #166534; }
.badge-blue { background: #dbeafe; color: #1e40af; }
.section-title--with-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
}
.section-title-right {
  display: flex; align-items: center; gap: 12px;
}
.section-meta { font-size: 13px; color: var(--text-tertiary); font-weight: 600; }

/* Legend */
.legend {
  display: flex;
  align-items: center;
  gap: 12px;
}
.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  white-space: nowrap;
}
.legend-item .indicator-icon {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  flex-shrink: 0;
}

/* View toggle button */
.view-toggle-btn {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-secondary);
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s var(--ease);
  white-space: nowrap;
}
.view-toggle-btn:hover {
  background: var(--bg-tertiary);
  border-color: var(--blue);
}

/* ===== Unified table ===== */
.grid-view-wrapper {
  position: relative;
}
.grid-table-wrapper {
  width: 100%;
  overflow: hidden;
}

.grid-table {
  border-collapse: collapse;
  font-size: 13px;
  width: 100%;
  table-layout: auto;
}

/* Fixed-width shared columns */
.col-rank {
  width: 36px;
  min-width: 36px;
  max-width: 36px;
  text-align: center;
  border-right: none !important;
}
.col-model {
  width: 200px;
  min-width: 200px;
  max-width: 200px;
  text-align: left !important;
  padding-left: 10px !important;
  border-right: none !important;
}
.col-grade {
  width: 62px;
  min-width: 62px;
  max-width: 62px;
  text-align: center;
  border-right: 2px solid rgba(255,255,255,0.18) !important;
}
/* Hide columns by mode toggle */
.hide-col {
  display: none !important;
}
.grid-table thead {
  background: #1a2332;
  color: #e2e8f0;
}
.group-header-row th {
  padding: 8px 4px;
  font-weight: 700;
  font-size: 11px;
  text-align: center;
  border-bottom: 2px solid rgba(255,255,255,0.15);
  border-right: 1px solid rgba(255,255,255,0.08);
  letter-spacing: 0.3px;
  white-space: nowrap;
  height: 36px;
  box-sizing: border-box;
}
.group-header-row th:last-child { border-right: none; }
.indicator-header-row,
.indicator-header-row th {
  height: 100px;
  max-height: 100px;
  box-sizing: border-box;
  overflow: hidden;
}
.indicator-row-spacer {
  width: 0 !important;
  min-width: 0 !important;
  max-width: 0 !important;
  padding: 0 !important;
  border: none !important;
  overflow: hidden;
  height: 100px;
}
.indicator-header-row th {
  padding: 0;
  border-right: 1px solid rgba(255,255,255,0.06);
  vertical-align: bottom;
}
.indicator-header-row th:last-child { border-right: none; }
.header-row-3 th {
  height: 0;
  padding: 0;
  border-right: 1px solid rgba(255,255,255,0.06);
  border-bottom: 2px solid rgba(255,255,255,0.15);
}
.header-row-3 th:last-child { border-right: none; }
.indicator-header-text {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-size: 10px;
  font-weight: 500;
  padding: 6px 2px;
  white-space: nowrap;
  display: inline-block;
  max-height: 88px;
  overflow: hidden;
}

/* Right-side column alignment */
.col-num-u { text-align: center !important; }

/* License columns: rowspan=2 merged cells */
.col-license {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  vertical-align: middle;
  letter-spacing: 0.5px;
}

/* Group colors */
.group-l1 { background: rgba(59,130,246,0.15); }
.group-l2 { background: rgba(16,185,129,0.15); }
.group-l3 { background: rgba(139,92,246,0.15); }
.group-l4 { background: rgba(245,158,11,0.15); }
.group-l5 { background: rgba(236,72,153,0.15); }
.group-o-model { background: rgba(20,184,166,0.15); }
.group-o-code  { background: rgba(139,92,246,0.15); }
.group-o-data  { background: rgba(245,158,11,0.15); }
.group-l1-cell { background: rgba(59,130,246,0.04); }
.group-l2-cell { background: rgba(16,185,129,0.04); }
.group-l3-cell { background: rgba(139,92,246,0.04); }
.group-l4-cell { background: rgba(245,158,11,0.04); }
.group-l5-cell { background: rgba(236,72,153,0.04); }
.group-o-model-cell { background: rgba(20,184,166,0.04); }
.group-o-code-cell  { background: rgba(139,92,246,0.04); }
.group-o-data-cell  { background: rgba(245,158,11,0.04); }
thead .group-l1-cell { background: rgba(59,130,246,0.12); }
thead .group-l2-cell { background: rgba(16,185,129,0.12); }
thead .group-l3-cell { background: rgba(139,92,246,0.12); }
thead .group-l4-cell { background: rgba(245,158,11,0.12); }
thead .group-l5-cell { background: rgba(236,72,153,0.12); }
thead .group-o-model-cell { background: rgba(20,184,166,0.12); }
thead .group-o-code-cell  { background: rgba(139,92,246,0.12); }
thead .group-o-data-cell  { background: rgba(245,158,11,0.12); }

.model-row {
  border-bottom: 1px solid var(--border-light);
  transition: background 0.12s;
}
.model-row:hover { background: var(--bg-secondary); }

.clickable-cell {
  cursor: pointer;
}
.clickable-cell:hover .model-name-text {
  color: var(--primary);
  text-decoration: underline;
}

.grid-table td {
  padding: 8px 4px;
  text-align: center;
}

/* Model cell: name + org */
.model-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
}
.model-name-text {
  font-weight: 700;
  color: var(--text);
  font-size: 13px;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.model-org-text {
  font-size: 11px;
  color: var(--text-tertiary);
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.7;
}

/* Indicator icons */
.indicator-wrapper {
  display: inline-block;
  cursor: pointer;
}
.indicator-icon {
  display: inline-block;
  width: 16px;
  height: 16px;
  border-radius: 3px;
  cursor: default;
  transition: transform 0.15s;
}
.indicator-wrapper:hover .indicator-icon {
  transform: scale(1.2);
}
.icon-complete { background: #22c55e; }
.icon-partial  { background: #f59e0b; }
.icon-missing  { background: #e5e7eb; }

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
.tooltip-col-name { font-weight: 700; font-size: 14px; }
.tooltip-status-icon { width: 14px; height: 14px; vertical-align: middle; }
.tooltip-status-text { font-size: 12px; color: #94a3b8; }
.tooltip-raw { font-size: 12px; color: #64748b; margin-left: auto; }
.tooltip-explanation {
  margin-bottom: 8px;
  color: #cbd5e1;
  font-size: 12px;
  line-height: 1.6;
}
.tooltip-urls { margin-top: 6px; }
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
.tooltip-url:hover { color: #93bbfc; text-decoration: underline; }
.tooltip-empty { color: #64748b; font-size: 12px; font-style: italic; }

/* Pagination */
.pagination-bar {
  margin-top: 20px; flex-wrap: wrap;
}
@media (max-width: 1024px) {
  .fb-row { gap: 10px; }
}
</style>
