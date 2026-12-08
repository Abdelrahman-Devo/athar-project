export type ThemePref = 'system' | 'light' | 'dark'
const KEY = 'athar:theme'

export const getTheme = (): ThemePref => {
  try { const v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark') return v } catch { /* ignore */ }
  return 'system'
}
export function applyTheme(p: ThemePref = getTheme()): void {
  const dark = p === 'dark' || (p === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  try { if (p === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p) } catch { /* ignore */ }
}
