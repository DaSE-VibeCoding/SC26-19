import { ref } from 'vue'

export function useAsyncData(fetchFn, opts = {}) {
  const data = ref(opts.default ?? null)
  const loading = ref(false)
  const error = ref(null)

  async function execute(...args) {
    loading.value = true
    error.value = null
    try {
      data.value = await fetchFn(...args)
    } catch (e) {
      error.value = e
    } finally {
      loading.value = false
    }
  }

  return { data, loading, error, execute }
}
