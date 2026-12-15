import { ref, watch } from 'vue'

const STORAGE_KEY = 'app-theme'

// Saved choice wins; otherwise follow the OS preference.
function resolveInitialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const theme = ref(resolveInitialTheme())

function applyTheme(value) {
  document.documentElement.dataset.theme = value
}

// Called from main.js before mount so the first paint uses the right palette.
export function initTheme() {
  applyTheme(theme.value)
}

// Persist only on explicit change, so an unset preference keeps following the OS default.
watch(theme, (value) => {
  applyTheme(value)
  localStorage.setItem(STORAGE_KEY, value)
})

export function useTheme() {
  const toggleTheme = () => {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }
  return { theme, toggleTheme }
}
