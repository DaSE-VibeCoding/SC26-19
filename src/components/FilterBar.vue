<template>
  <div class="filter-bar">
    <div class="fb-row">
      <div class="fb-group">
        <span class="fb-label">📊 指标</span>
        <div class="fp-toggle-group">
          <button class="fp-btn" :class="{ active: metric === 'likes' }" @click="$emit('update:metric', 'likes')">Likes</button>
          <button class="fp-btn" :class="{ active: metric === 'downloads' }" @click="$emit('update:metric', 'downloads')">Downloads</button>
        </div>
      </div>

      <div class="fb-group">
        <span class="fb-label">完整性</span>
        <select class="fp-select" :value="completenessLevel" @change="$emit('update:completenessLevel', $event.target.value)">
          <option value="">全部</option>
          <option value="L1">L1</option>
          <option value="L2">L2</option>
          <option value="L3">L3</option>
          <option value="L4">L4</option>
          <option value="L5">L5</option>
        </select>
      </div>

      <div class="fb-group">
        <span class="fb-label">开放性</span>
        <select class="fp-select" :value="opennessLevel" @change="$emit('update:opennessLevel', $event.target.value)">
          <option value="">全部</option>
          <option value="O1">O1</option>
          <option value="O2">O2</option>
          <option value="O3">O3</option>
        </select>
      </div>

      <div class="fb-group">
        <span class="fb-label">区域</span>
        <select class="fp-select" :value="region" @change="$emit('update:region', $event.target.value)">
          <option value="">全部</option>
          <option v-for="r in regions" :key="r" :value="r">{{ r }}</option>
        </select>
      </div>

      <div class="fb-group">
        <span class="fb-label">机构类型</span>
        <select class="fp-select" :value="orgType" @change="$emit('update:orgType', $event.target.value)">
          <option value="">全部</option>
          <option v-for="o in orgTypes" :key="o" :value="o">{{ o }}</option>
        </select>
      </div>

      <div class="fb-group fb-search">
        <input
          class="fp-input"
          :value="searchQuery"
          @input="$emit('update:searchQuery', $event.target.value)"
          placeholder="搜索模型或机构..."
        />
      </div>
    </div>

    <div v-if="activeTags.length" class="fb-tags">
      <span v-for="tag in activeTags" :key="tag.key" class="fb-tag">
        {{ tag.label }}
        <button class="fb-tag-x" @click="tag.clear">&times;</button>
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  metric: { type: String, default: 'likes' },
  completenessLevel: { type: String, default: '' },
  opennessLevel: { type: String, default: '' },
  region: { type: String, default: '' },
  orgType: { type: String, default: '' },
  searchQuery: { type: String, default: '' },
  regions: { type: Array, default: () => [] },
  orgTypes: { type: Array, default: () => [] },
})

const emit = defineEmits([
  'update:metric',
  'update:completenessLevel',
  'update:opennessLevel',
  'update:region',
  'update:orgType',
  'update:searchQuery',
])

const activeTags = computed(() => {
  const tags = []
  if (props.completenessLevel) tags.push({ key: 'cl', label: `完整性: ${props.completenessLevel}`, clear: () => emit('update:completenessLevel', '') })
  if (props.opennessLevel) tags.push({ key: 'ol', label: `开放性: ${props.opennessLevel}`, clear: () => emit('update:opennessLevel', '') })
  if (props.region) tags.push({ key: 'rg', label: `区域: ${props.region}`, clear: () => emit('update:region', '') })
  if (props.orgType) tags.push({ key: 'ot', label: `类型: ${props.orgType}`, clear: () => emit('update:orgType', '') })
  if (props.searchQuery) tags.push({ key: 'sq', label: `搜索: ${props.searchQuery}`, clear: () => emit('update:searchQuery', '') })
  return tags
})
</script>

<style scoped>
.filter-bar { margin-bottom: 24px; }
.fb-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: rgba(239, 233, 222, 0.72);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}
.fb-group {
  display: flex;
  align-items: center;
  gap: 8px;
}
.fb-label {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-tertiary);
  white-space: nowrap;
}
.fb-search { flex: 1; min-width: 180px; }
.fb-search .fp-input { width: 100%; }
.fb-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.fb-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  background: var(--primary-soft);
  color: var(--primary-active);
}
.fb-tag-x {
  border: none;
  background: none;
  color: inherit;
  font-size: 14px;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  opacity: 0.7;
}
.fb-tag-x:hover { opacity: 1; }

/* Reuse Openness.vue filter styles */
.fp-toggle-group {
  display: flex;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--surface);
}
.fp-btn {
  padding: 6px 14px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all .15s;
}
.fp-btn.active {
  background: var(--surface-dark);
  color: var(--text-inverse, #fff);
}
.fp-btn:hover:not(.active) { background: var(--surface-card); }
.fp-select {
  padding: 9px 36px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background-color: rgba(255, 253, 248, 0.92);
  color: var(--text);
  font-size: 13px;
  font-weight: 800;
  outline: none;
  cursor: pointer;
}
.fp-select:focus { border-color: var(--primary); background-color: var(--surface); }
.fp-input {
  min-height: 40px;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: rgba(255, 253, 248, 0.92);
  color: var(--text);
  font-size: 13px;
  outline: none;
}
.fp-input::placeholder { color: var(--text-tertiary); }
.fp-input:focus { border-color: var(--primary); background: var(--surface); }
</style>
