<template>
  <header class="navbar">
    <div class="navbar-inner">
      <router-link to="/" class="navbar-logo">
        <svg class="brand-mark" width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill="#181715"/>
          <path d="M16 6v20M6 16h20M9.4 9.4l13.2 13.2M22.6 9.4 9.4 22.6" stroke="#faf9f5" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="16" cy="16" r="3.2" fill="#cc785c"/>
        </svg>
        <span class="navbar-brand">OpenGauge</span>
      </router-link>

      <nav ref="navRef" class="navbar-nav" :aria-label="t('Primary navigation', '主导航')">
        <router-link
          v-for="item in visibleItems" :key="item.path"
          :to="item.path"
          class="navbar-link"
          :class="{ active: isActive(item.path) }"
        >
          <span class="nav-dot" aria-hidden="true"></span>
          <span>{{ item.label }}</span>
        </router-link>

        <div v-if="overflowItems.length" class="nav-more-wrap">
          <button
            class="navbar-link nav-more-btn"
            :class="{ active: overflowActive }"
            type="button"
            aria-haspopup="menu"
            :aria-expanded="showMore"
            aria-controls="more-navigation"
            @click.stop="showMore = !showMore"
            @blur="onMoreBlur"
          >
            <span class="nav-dot" aria-hidden="true"></span>
            <span>{{ t('More', '更多') }}</span>
            <svg class="more-chevron" :class="{ open: showMore }" width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <div v-if="showMore" id="more-navigation" class="more-dropdown" role="menu">
            <router-link
              v-for="item in overflowItems" :key="item.path"
              :to="item.path"
              class="navbar-link more-dropdown-item"
              :class="{ active: isActive(item.path) }"
              @click="showMore = false"
            >
              <span class="nav-dot" aria-hidden="true"></span>
              <span>{{ item.label }}</span>
            </router-link>
          </div>
        </div>
      </nav>

      <button class="locale-toggle" type="button" @click="toggleLocale">
        <span :class="{ active: locale === 'zh' }">中</span><span>/</span><span :class="{ active: locale === 'en' }">EN</span>
      </button>
      <div class="navbar-search">
        <form role="search" @submit.prevent="handleSearch">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
               stroke="#9ca3af" stroke-width="2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            v-model="searchQuery"
            type="text"
            :aria-label="t('Search Hugging Face repositories', '搜索 Hugging Face 仓库')"
            autocomplete="off"
            :placeholder="t('Search Hugging Face repos...', '搜索 Hugging Face 仓库...')"
            @input="onSearchInput"
            @focus="showResults = results.length > 0"
            @blur="hideResultsDelayed"
          />
        </form>
        <!-- Search dropdown -->
        <div v-if="showResults && results.length" class="search-dropdown">
          <div
            v-for="item in results" :key="item.type + '/' + item.id"
            class="search-item"
            @mousedown.prevent="goToRepo(item)"
          >
            <span class="result-badge" :class="'badge-' + item.type">{{ item.type }}</span>
            <span class="result-name">{{ item.id }}</span>
            <span class="result-likes">{{ item.likes }} {{ t('likes', '点赞') }}</span>
          </div>
        </div>
        <div v-if="showResults && !results.length && searchQuery.length >= 2 && !searching" class="search-dropdown">
          <div class="search-empty">{{ t('No results found', '未找到结果') }}</div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { searchRepos } from '../api/stats'
import { useLocale } from '../composables/useLocale'
import { buildRepoDetailRoute } from '../utils/repoRoute'

const route = useRoute()
const router = useRouter()
const { locale, toggleLocale, t } = useLocale()
const searchQuery = ref('')
const results = ref([])
const showResults = ref(false)
const searching = ref(false)
let debounceTimer = null

const navItems = computed(() => [
  { path: '/models', label: t('Models', '模型') },
  { path: '/datasets', label: t('Datasets', '数据集') },
  { path: '/papers', label: t('Papers', '论文') },
  { path: '/posts', label: t('Posts', '帖子') },
  { path: '/spaces', label: t('Spaces', '空间') },
  { path: '/users', label: t('Users', '用户') },
  { path: '/articles', label: t('Articles', '文章') },
  { path: '/openness', label: t('Openness', '开放性') },
  { path: '/modelrank', label: 'ModelRank' },
])

// --- Overflow detection ---
const navRef = ref(null)
const showMore = ref(false)
const overflowCount = ref(0)

const visibleItems = computed(() => {
  if (overflowCount.value === 0) return navItems.value
  return navItems.value.slice(0, Math.max(2, navItems.value.length - overflowCount.value))
})

const overflowItems = computed(() => {
  if (overflowCount.value === 0) return []
  return navItems.value.slice(Math.max(2, navItems.value.length - overflowCount.value))
})

const overflowActive = computed(() => {
  return overflowItems.value.some(item => isActive(item.path))
})

let measuring = false

function measureOverflow() {
  if (measuring) return
  measuring = true

  const nav = navRef.value
  if (!nav) { measuring = false; return }

  // Reset to full visibility to measure
  overflowCount.value = 0

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const nav = navRef.value
      if (!nav) { measuring = false; return }

      // All items fit, keep showing all
      if (nav.scrollWidth <= nav.clientWidth + 1) {
        measuring = false
        return
      }

      // Count overflowing items, reserving ~90px for the "More" button
      const moreBtnWidth = 90
      const availableRight = nav.getBoundingClientRect().right - moreBtnWidth
      const links = nav.querySelectorAll('.navbar-link:not(.nav-more-btn)')

      if (!links.length || links.length <= 1) { measuring = false; return }

      let hidden = 0
      for (let i = links.length - 1; i >= 1; i--) {
        const rect = links[i].getBoundingClientRect()
        if (rect.right > availableRight) {
          hidden++
        } else {
          break
        }
      }

      overflowCount.value = hidden
      measuring = false
    })
  })
}

function onMoreBlur() {
  // Delay to allow click on dropdown items
  setTimeout(() => { showMore.value = false }, 200)
}

let resizeObserver = null

onMounted(() => {
  measureOverflow()
  resizeObserver = new ResizeObserver(measureOverflow)
  if (navRef.value) resizeObserver.observe(navRef.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  clearTimeout(debounceTimer)
})

function isActive(path) {
  return route.path.startsWith(path)
}

function onSearchInput() {
  const q = searchQuery.value.trim()
  clearTimeout(debounceTimer)
  if (q.length < 2) { results.value = []; showResults.value = false; return }
  searching.value = true
  debounceTimer = setTimeout(async () => {
    try { results.value = await searchRepos(q); showResults.value = true }
    catch { results.value = [] }
    finally { searching.value = false }
  }, 400)
}

function handleSearch() {
  const q = searchQuery.value.trim()
  if (!q) return
  if (results.value.length) { goToRepo(results.value[0]); return }

  const location = buildRepoDetailRoute('models', q)
  if (!location) return

  searchQuery.value = ''; results.value = []; showResults.value = false
  router.push(location)
}

function goToRepo(item) {
  const location = buildRepoDetailRoute(item.type, item.id)
  if (!location) return

  searchQuery.value = ''; results.value = []; showResults.value = false
  router.push(location)
}

function hideResultsDelayed() {
  setTimeout(() => { showResults.value = false }, 200)
}
</script>

<style scoped>
.navbar {
  background: #fff;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 50;
  box-shadow: var(--shadow-sm);
}
.navbar-inner {
  display: flex;
  align-items: center;
  gap: 24px;
  max-width: 1680px;
  margin: 0 auto;
  padding: 0 24px;
  height: 56px;
}
.navbar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.navbar-brand {
  font-size: 17px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: -0.3px;
}
.navbar-nav {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.navbar-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  white-space: nowrap;
  transition: all .15s var(--ease);
  text-decoration: none;
  flex-shrink: 0;
}
.navbar-link:hover { background: var(--bg-secondary); color: var(--text); }
.navbar-link:focus-visible {
  outline: 3px solid rgba(204, 120, 92, 0.28);
  outline-offset: 2px;
}
.navbar-link.active {
  background: #fef3c7;
  color: #92400e;
  font-weight: 600;
}
.nav-emoji { font-size: 15px; }

/* More dropdown */
.nav-more-wrap {
  position: relative;
  flex-shrink: 0;
}
.nav-more-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  gap: 4px;
}
.more-chevron {
  transition: transform 0.18s var(--ease);
  flex-shrink: 0;
  color: var(--text-tertiary);
}
.more-chevron.open {
  transform: rotate(180deg);
}
.more-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 160px;
  padding: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  z-index: 101;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.more-dropdown-item {
  border: none;
  background: transparent;
  text-align: left;
  width: 100%;
  font-family: inherit;
}

.navbar-search {
  position: relative;
  flex-shrink: 0;
}
.locale-toggle { display:inline-flex;align-items:center;gap:4px;min-height:34px;padding:6px 9px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text-tertiary);font:700 11px inherit;cursor:pointer;flex-shrink:0; }
.locale-toggle:hover { border-color:var(--primary); }
.locale-toggle .active { color:var(--primary-active); }
.navbar-search form {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  border: 1px solid transparent;
  transition: all .15s;
}
.navbar-search form:focus-within {
  border-color: var(--border-focus);
  background: #fff;
}
.navbar-search input {
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  color: var(--text);
  width: 160px;
}
.navbar-search input::placeholder { color: var(--text-tertiary); }
.search-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 6px;
  width: 320px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-lg);
  max-height: 300px;
  overflow-y: auto;
  z-index: 100;
}
.search-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid var(--border-light);
  font-size: 13px;
}
.search-item:last-child { border-bottom: none; }
.search-item:hover { background: var(--bg-secondary); }
.result-badge {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  flex-shrink: 0;
}
.result-badge.badge-models { background: #dbeafe; color: #1e40af; }
.result-badge.badge-datasets { background: #d1fae5; color: #065f46; }
.result-badge.badge-spaces { background: #e9d5ff; color: #6b21a8; }
.result-badge.badge-papers { background: #fed7aa; color: #9a3412; }
.result-name {
  flex: 1;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.result-likes { font-size: 11px; color: var(--text-tertiary); flex-shrink: 0; }
.search-empty {
  padding: 12px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 13px;
}
@media (max-width: 768px) {
  .navbar-inner { padding: 0 12px; gap: 12px; }
  .navbar-brand { display: none; }
  .navbar-search input { width: 100px; }
}

/* Claude-inspired navigation skin */
.navbar {
  background: rgba(252, 250, 246, 0.96);
  border-bottom: 1px solid var(--border);
  box-shadow: none;
  backdrop-filter: blur(14px);
}
.navbar-inner {
  height: 64px;
  width: calc(100vw - 48px);
  max-width: none;
  gap: 30px;
  padding: 0;
}
.navbar-logo { gap: 12px; }
.brand-mark {
  flex-shrink: 0;
  filter: drop-shadow(0 1px 1px rgba(20, 20, 19, 0.12));
}
.navbar-brand {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.navbar-nav { justify-content: center; gap: 13px; }
.navbar-link {
  min-height: 36px;
  padding: 8px 7px;
  border-radius: var(--radius);
  color: #171717;
  font-size: 15px;
  font-weight: 650;
}
.navbar-link:hover {
  background: transparent;
  color: var(--primary-active);
}
.navbar-link.active {
  background: transparent;
  color: #171717;
  font-weight: 750;
}
.nav-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #ff5a1f;
  opacity: 1;
}
.navbar-link.active .nav-dot {
  background: var(--primary);
  opacity: 1;
}

/* Claude more dropdown skin */
.more-dropdown {
  background: var(--surface);
  border-color: var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}
.more-dropdown-item:hover {
  background: var(--surface-card);
}

.navbar-search form {
  min-height: 40px;
  padding: 9px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
}
.navbar-search form:focus-within {
  border-color: var(--primary);
  background: var(--surface);
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.14);
}
.navbar-search input {
  width: 250px;
  font-size: 14px;
}
.locale-toggle {
  min-height: 40px;
  padding: 8px 15px;
  border-radius: 10px;
  font-size: 14px;
  background: var(--surface);
}
.search-dropdown {
  margin-top: 10px;
  background: var(--surface);
  border-color: var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}
.search-item { padding: 11px 14px; }
.search-item:hover { background: var(--surface-card); }
.result-badge.badge-models,
.result-badge.badge-datasets,
.result-badge.badge-spaces,
.result-badge.badge-papers {
  background: var(--surface-card);
  color: var(--text-secondary);
}

@media (max-width: 1100px) {
  .navbar-inner { gap: 16px; }
  .navbar-search input { width: 140px; }
}
@media (max-width: 640px) {
  .navbar-inner { height: auto; min-height: 64px; padding-block: 10px; flex-wrap: wrap; }
  .navbar-nav { order: 3; flex-basis: 100%; overflow-x: auto; padding-bottom: 2px; }
  .navbar-link { min-height: 40px; }
  .navbar-search { margin-left: auto; }
  .navbar-search input { width: min(42vw, 180px); }
  .search-dropdown { width: min(320px, calc(100vw - 24px)); }
}
</style>
