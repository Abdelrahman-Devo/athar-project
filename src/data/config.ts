export interface AppConfig { supabaseUrl: string; supabaseKey: string }

const valid = (u: string): boolean => { try { return new URL(u).protocol === 'https:' } catch { return false } }

/**
 * الإعداد من public/config.json (قيم عامة فقط) أو من متغيرات البناء.
 * إن لم يكتمل الإعداد يعمل التطبيق في الوضع المحلي بدل أن يتعطل.
 */
export async function loadConfig(): Promise<AppConfig | null> {
  let url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
  let key = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ?? ''
  if (!url || !key) {
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}config.json`, { cache: 'no-store' })
      if (r.ok) { const j = await r.json(); url = j.supabaseUrl ?? ''; key = j.supabaseKey ?? '' }
    } catch { /* لا إعداد */ }
  }
  url = url.trim(); key = key.trim()
  if (!valid(url) || !key) return null
  // مفتاح سري بالخطأ؟ نرفضه تمامًا حتى لا يصل إلى المتصفح.
  if (key.startsWith('sb_secret_')) throw new Error('تم وضع مفتاح سري (sb_secret_) في الإعداد. استخدم المفتاح العام sb_publishable_ فقط.')
  return { supabaseUrl: url, supabaseKey: key }
}
