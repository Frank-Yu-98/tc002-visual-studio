// src/i18n/index.js
import { ref, computed } from 'vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import zhCN from './locales/zh-CN.json'
import enUS from './locales/en-US.json'

const STORAGE_KEY = 'ulanzi_studio_locale'
const DICTS = { 'zh-CN': zhCN, 'en-US': enUS }
const ELEMENT_LOCALES = { 'zh-CN': zhCn, 'en-US': en }

export const SUPPORTED_LOCALES = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' }
]

function detectLocale() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved && DICTS[saved]) return saved
  return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'
}

export const currentLocale = ref(detectLocale())
export const elementLocale = computed(() => ELEMENT_LOCALES[currentLocale.value] || en)

export function setLocale(locale, titleKey = 'app.title') {
  if (!DICTS[locale]) return
  currentLocale.value = locale
  localStorage.setItem(STORAGE_KEY, locale)
  document.documentElement.lang = locale
  document.title = t(titleKey)
}

export function t(key, params = {}) {
  const cur = DICTS[currentLocale.value] || {}
  const fallback = DICTS['en-US'] || {}
  const template = cur[key] ?? fallback[key] ?? key
  return String(template).replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`
  )
}