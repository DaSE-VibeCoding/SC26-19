import { reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export function useFilters(defaults = {}) {
  const route = useRoute()
  const router = useRouter()

  // Initialize from URL query params, falling back to defaults
  const initial = {}
  for (const [key, defaultVal] of Object.entries(defaults)) {
    initial[key] = route.query[key] || defaultVal
  }

  const filters = reactive(initial)

  // Sync filter changes back to URL
  watch(filters, (newVal) => {
    const query = {}
    for (const [key, val] of Object.entries(newVal)) {
      if (val !== defaults[key]) {
        query[key] = val
      }
    }
    router.replace({ query })
  })

  function reset() {
    for (const [key, val] of Object.entries(defaults)) {
      filters[key] = val
    }
  }

  return { filters, reset }
}
