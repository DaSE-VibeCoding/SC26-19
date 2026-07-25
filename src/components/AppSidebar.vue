<template>
  <aside class="sidebar">
    <div class="sidebar-logo">
      <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="14" fill="#181715"/>
          <path d="M16 6v20M6 16h20M9.4 9.4l13.2 13.2M22.6 9.4 9.4 22.6" stroke="#faf9f5" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="16" cy="16" r="3.2" fill="#cc785c"/>
      </svg>
      <span class="sidebar-brand">OpenGauge</span>
    </div>

    <div class="sidebar-search-wrap">
      <form class="sidebar-search" @submit.prevent="handleSearch">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
             stroke="#9ca3af" stroke-width="2" stroke-linecap="round">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search repos..."
          class="search-input"
          @input="onSearchInput"
          @focus="showResults = results.length > 0"
          @blur="hideResultsDelayed"
        />
        <span v-if="searching" class="search-spinner"></span>
      </form>
      <div v-if="showResults && results.length" class="search-results">
        <div
          v-for="item in results" :key="item.type + '/' + item.id"
          class="search-result-item"
          @mousedown.prevent="goToRepo(item)"
        >
          <span class="result-type-badge" :class="'badge-' + item.type">{{ item.type }}</span>
          <span class="result-name">{{ item.id }}</span>
          <span class="result-likes">❤️ {{ item.likes }}</span>
        </div>
      </div>
      <div v-if="showResults && !results.length && searchQuery.length >= 2 && !searching" class="search-results">
        <div class="search-no-result">No results found</div>
      </div>
    </div>

    <nav class="sidebar-nav">
      <router-link
        v-for="item in navItems" :key="item.path"
        :to="item.path"
        class="nav-item"
        :class="{ active: isActive(item.path) }"
      >
        <span class="nav-emoji">{{ item.emoji }}</span>
        <span>{{ item.label }}</span>
      </router-link>
    </nav>
  </aside>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { searchRepos } from '../api/stats'
import { buildRepoDetailRoute } from '../utils/repoRoute'

const route = useRoute()
const router = useRouter()
const searchQuery = ref('')
const results = ref([])
const showResults = ref(false)
const searching = ref(false)

let debounceTimer = null

function onSearchInput() {
  const q = searchQuery.value.trim()
  clearTimeout(debounceTimer)
  if (q.length < 2) {
    results.value = []
    showResults.value = false
    return
  }
  searching.value = true
  debounceTimer = setTimeout(async () => {
    try {
      results.value = await searchRepos(q)
      showResults.value = true
    } catch {
      results.value = []
    } finally {
      searching.value = false
    }
  }, 400)
}

function handleSearch() {
  const q = searchQuery.value.trim()
  if (!q) return
  // If there's a top result, navigate to it
  if (results.value.length) {
    goToRepo(results.value[0])
    return
  }

  const location = buildRepoDetailRoute('models', q)
  if (!location) return

  searchQuery.value = ''
  results.value = []
  showResults.value = false
  router.push(location)
}

function goToRepo(item) {
  const location = buildRepoDetailRoute(item.type, item.id)
  if (!location) return

  searchQuery.value = ''
  results.value = []
  showResults.value = false
  router.push(location)
}

function hideResultsDelayed() {
  setTimeout(() => { showResults.value = false }, 200)
}const navItems = [
  { path: '/', emoji: '📊', label: 'Overview' },
  { path: '/models', emoji: '🤖', label: 'Models' },
  { path: '/datasets', emoji: '📦', label: 'Datasets' },
  { path: '/papers', emoji: '📄', label: 'Papers' },
  { path: '/posts', emoji: '💬', label: 'Posts' },
  { path: '/spaces', emoji: '🚀', label: 'Spaces' },
  { path: '/articles', emoji: '✍️', label: 'Articles' },
  { path: '/openness', emoji: '🔓', label: 'Openness' },
  { path: '/ecosystem', emoji: '🔬', label: 'Ecosystem' },
  { path: '/modelrank', emoji: '🏆', label: 'ModelRank' },
]

function isActive(path) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>

<style scoped>
.sidebar {
  width: 240px;
  min-height: 100vh;
  background: #fff;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 20px 16px;
  flex-shrink: 0;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 8px;
  margin-bottom: 20px;
}
.sidebar-brand {
  font-size: 17px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: -0.3px;
}
.sidebar-search-wrap {
  position: relative;
  margin-bottom: 20px;
}
.sidebar-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  font-size: 13px;
  color: var(--text-tertiary);
  cursor: text;
}
.sidebar-search:hover { background: var(--bg-tertiary); }
.search-input {
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  color: var(--text);
  width: 100%;
}
.search-input::placeholder { color: var(--text-tertiary); }
.search-spinner {
  width: 12px;
  height: 12px;
  border: 2px solid var(--border);
  border-top-color: var(--blue);
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.search-results {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 4px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  max-height: 300px;
  overflow-y: auto;
  z-index: 100;
}
.search-result-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid var(--border-light);
  font-size: 13px;
}
.search-result-item:last-child { border-bottom: none; }
.search-result-item:hover { background: var(--bg-secondary); }
.result-type-badge {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  flex-shrink: 0;
}
.result-type-badge.badge-models { background: #dbeafe; color: #1e40af; }
.result-type-badge.badge-datasets { background: #d1fae5; color: #065f46; }
.result-type-badge.badge-spaces { background: #e9d5ff; color: #6b21a8; }
.result-type-badge.badge-papers { background: #fed7aa; color: #9a3412; }
.result-name {
  flex: 1;
  color: var(--text);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.result-likes {
  font-size: 11px;
  color: var(--text-tertiary);
  flex-shrink: 0;
}
.search-no-result {
  padding: 12px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 13px;
}
.sidebar-nav { display: flex; flex-direction: column; gap: 2px; }
.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  transition: all 0.15s var(--ease);
  text-decoration: none;
}
.nav-item:hover { background: var(--bg-secondary); color: var(--text); }
.nav-item.active {
  background: #fef3c7;
  color: #92400e;
  font-weight: 600;
}
.nav-emoji { font-size: 16px; width: 22px; text-align: center; }
</style>
