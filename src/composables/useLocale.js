import { computed, ref } from 'vue'

const saved = typeof window !== 'undefined' ? localStorage.getItem('opengauge-locale') : null
export const locale = ref(saved === 'zh' ? 'zh' : 'en')

export function useLocale() {
  const isZh = computed(() => locale.value === 'zh')
  const t = (en, zh) => locale.value === 'zh' ? zh : en
  function setLocale(next) {
    locale.value = next === 'zh' ? 'zh' : 'en'
    if (typeof window !== 'undefined') localStorage.setItem('opengauge-locale', locale.value)
    if (typeof document !== 'undefined') document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : 'en'
  }
  const toggleLocale = () => setLocale(locale.value === 'zh' ? 'en' : 'zh')
  return { locale, isZh, t, setLocale, toggleLocale }
}
