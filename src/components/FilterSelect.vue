<template>
  <div ref="rootEl" class="og-filter-select" :class="{ open }">
    <button
      ref="buttonEl"
      type="button"
      class="filter-select-trigger"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggle"
      @keydown="onTriggerKeydown"
    >
      <span class="filter-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4 7h4M14 7h6M10 5v4M4 17h7M17 17h3M13 15v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="11" cy="7" r="2" stroke="currentColor" stroke-width="2"/>
          <circle cx="14" cy="17" r="2" stroke="currentColor" stroke-width="2"/>
        </svg>
      </span>
      <span class="filter-select-label">{{ selectedLabel }}</span>
      <span class="chevron" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
    </button>

    <Transition name="select-pop">
      <div v-if="open" class="filter-select-menu" role="listbox" :aria-activedescendant="activeOptionId">
        <button
          v-for="(option, idx) in normalizedOptions"
          :id="optionId(idx)"
          :key="option.value"
          type="button"
          class="filter-select-option"
          :class="{ selected: option.value === modelValue, active: idx === activeIndex }"
          role="option"
          :aria-selected="option.value === modelValue"
          @mouseenter="activeIndex = idx"
          @click="selectOption(option)"
        >
          <span>{{ option.label }}</span>
          <svg v-if="option.value === modelValue" class="check" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m5 12 4 4L19 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'change'])

const rootEl = ref(null)
const buttonEl = ref(null)
const open = ref(false)
const activeIndex = ref(0)

const normalizedOptions = computed(() =>
  props.options.map(option => (
    typeof option === 'object'
      ? { value: option.value, label: option.label ?? option.value }
      : { value: option, label: option }
  ))
)

const selectedLabel = computed(() => {
  const selected = normalizedOptions.value.find(option => option.value === props.modelValue)
  return selected?.label || normalizedOptions.value[0]?.label || 'Select'
})

const activeOptionId = computed(() => optionId(activeIndex.value))

function optionId(index) {
  return `filter-option-${index}`
}

function openMenu() {
  const selectedIndex = normalizedOptions.value.findIndex(option => option.value === props.modelValue)
  activeIndex.value = Math.max(0, selectedIndex)
  open.value = true
  document.addEventListener('mousedown', onDocumentMouseDown)
}

function closeMenu() {
  open.value = false
  document.removeEventListener('mousedown', onDocumentMouseDown)
}

function toggle() {
  if (open.value) closeMenu()
  else openMenu()
}

function selectOption(option) {
  if (option.value !== props.modelValue) {
    emit('update:modelValue', option.value)
    nextTick(() => emit('change', option.value))
  }
  closeMenu()
  buttonEl.value?.focus()
}

function moveActive(delta) {
  const count = normalizedOptions.value.length
  if (!count) return
  activeIndex.value = (activeIndex.value + delta + count) % count
}

function onTriggerKeydown(event) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (!open.value) openMenu()
    else moveActive(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) openMenu()
    else moveActive(-1)
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!open.value) openMenu()
    else selectOption(normalizedOptions.value[activeIndex.value])
  } else if (event.key === 'Escape') {
    closeMenu()
  }
}

function onDocumentMouseDown(event) {
  if (!rootEl.value?.contains(event.target)) closeMenu()
}

watch(() => props.options, () => {
  if (activeIndex.value >= normalizedOptions.value.length) activeIndex.value = 0
})

onBeforeUnmount(closeMenu)
</script>

<style scoped>
.og-filter-select {
  position: relative;
  display: inline-flex;
  min-width: 136px;
  z-index: 20;
}
.filter-select-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  padding: 9px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: rgba(255, 253, 248, 0.94);
  color: var(--text);
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 1px 0 rgba(20, 20, 19, 0.04);
  transition: border-color 0.16s var(--ease), background 0.16s var(--ease), box-shadow 0.16s var(--ease);
}
.filter-select-trigger:hover,
.og-filter-select.open .filter-select-trigger {
  background: var(--surface);
  border-color: color-mix(in srgb, var(--primary) 38%, var(--border));
}
.og-filter-select.open .filter-select-trigger {
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.12);
}
.filter-icon,
.chevron {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--primary-active);
  flex-shrink: 0;
}
.filter-icon svg {
  width: 15px;
  height: 15px;
}
.chevron {
  color: var(--text-tertiary);
  transition: transform 0.18s var(--ease);
}
.chevron svg {
  width: 14px;
  height: 14px;
}
.og-filter-select.open .chevron {
  transform: rotate(180deg);
}
.filter-select-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.filter-select-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 100%;
  width: max-content;
  max-width: min(280px, 80vw);
  padding: 6px;
  border: 1px solid color-mix(in srgb, var(--primary) 22%, var(--border));
  border-radius: 8px;
  background: rgba(255, 253, 248, 0.98);
  box-shadow: 0 18px 44px rgba(20, 20, 19, 0.14);
  transform-origin: top right;
  z-index: 100;
}
.filter-select-option {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16px;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 36px;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
}
.filter-select-option:hover,
.filter-select-option.active {
  background: color-mix(in srgb, var(--primary-soft) 52%, var(--surface));
  color: var(--primary-active);
}
.filter-select-option.selected {
  color: var(--text);
  background: var(--surface-card);
}
.check {
  width: 15px;
  height: 15px;
  color: var(--primary-active);
}
.select-pop-enter-active,
.select-pop-leave-active {
  transition: opacity 0.14s var(--ease), transform 0.14s var(--ease);
}
.select-pop-enter-from,
.select-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}
</style>
