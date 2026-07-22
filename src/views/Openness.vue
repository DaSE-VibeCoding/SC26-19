<template>
  <div class="openness-module">
    <PageHeader title="开源大模型分级评估" subtitle="Openness & Completeness Assessment across 870+ models" />

    <!-- Tab Navigation -->
    <div class="tab-nav">
      <button
        v-for="tab in tabs" :key="tab.key"
        class="tab-btn" :class="{ active: activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        <span v-if="tab.flag" class="fi tab-flag" :class="'fi-' + tab.flag"></span>
        <span v-else class="tab-emoji">{{ tab.emoji }}</span>
        {{ tab.label }}
      </button>
    </div>

    <!-- Tab Content -->
    <div class="tab-content">
      <KeepAlive>
        <component :is="currentTabComponent" :filters="pendingFilters" @navigate="handleNavigate" />
      </KeepAlive>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, markRaw, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import OverviewTab from './openness/OverviewTab.vue'
import RegionTab from './openness/RegionTab.vue'
import ChinaTab from './openness/ChinaTab.vue'
import OrgTypeTab from './openness/OrgTypeTab.vue'
import L5RankTab from './openness/L5RankTab.vue'
import QuadrantTab from './openness/QuadrantTab.vue'
const tabs = [
  { key: 'overview', emoji: '📊', label: '主榜总览', component: markRaw(OverviewTab) },
  { key: 'region', emoji: '🌍', label: '地区对比', component: markRaw(RegionTab) },
  { key: 'china', emoji: '', flag: 'cn', label: '中国机构', component: markRaw(ChinaTab) },
  { key: 'orgtype', emoji: '🏢', label: '组织类型', component: markRaw(OrgTypeTab) },
  { key: 'l5rank', emoji: '🏆', label: '排行榜', component: markRaw(L5RankTab) },
  { key: 'quadrant', emoji: '🫧', label: '四象限分析', component: markRaw(QuadrantTab) },
]

const activeTab = ref('overview')
const pendingFilters = ref(null)

const route = useRoute()
onMounted(() => {
  const q = route.query
  if (q.tab && tabs.some(t => t.key === q.tab)) {
    activeTab.value = q.tab
  }
  if (q.l_levels || q.o_levels) {
    pendingFilters.value = {
      lLevels: q.l_levels ? q.l_levels.split(',') : [],
      oLevels: q.o_levels ? q.o_levels.split(',') : [],
    }
  }
})

function handleNavigate(payload) {
  if (typeof payload === 'string') {
    activeTab.value = payload
    pendingFilters.value = null
  } else {
    // payload = { tab: 'l5rank', lLevels: ['L2'], oLevels: ['O3'] }
    pendingFilters.value = { lLevels: payload.lLevels || [], oLevels: payload.oLevels || [] }
    activeTab.value = payload.tab
  }
}

const currentTabComponent = computed(() =>
  tabs.find(t => t.key === activeTab.value)?.component || OverviewTab
)
</script>

<style scoped>
.openness-module {
  animation: fadeIn 0.35s var(--ease) both;
}
.tab-nav {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--bg-tertiary);
  border-radius: 12px;
  margin-bottom: 28px;
  overflow-x: auto;
}
.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border-radius: 8px;
  white-space: nowrap;
  transition: all 0.15s var(--ease);
}
.tab-btn:hover:not(.active) {
  background: var(--bg-secondary);
  color: var(--text);
}
.tab-btn.active {
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--shadow-sm);
}
.tab-emoji {
  font-size: 16px;
}
.tab-flag {
  font-size: 16px;
  line-height: 1;
}
.tab-content {
  min-height: 400px;
}
@media (max-width: 640px) {
  .tab-nav { gap: 2px; padding: 3px; }
  .tab-btn { padding: 8px 12px; font-size: 12px; }
  .tab-emoji { font-size: 14px; }
}
</style>
