import { dayMinutes, nowMinutesAt, PRAYERS, type Place, type PrayerKey } from './prayer'
import { toISO } from './dates'

/**
 * تذكيرات محلية على الجهاز. تعمل ما دام التطبيق مفتوحًا (ولو في الخلفية القريبة)،
 * ولا تصل والتطبيق مغلق تمامًا، لأن ذلك يحتاج خادم دفع لا يوفره هذا الإصدار.
 */
export interface ReminderSettings { prayers: boolean; before: number; evening: boolean; eveningAt: string }
export const DEFAULT_REMINDERS: ReminderSettings = { prayers: false, before: 0, evening: false, eveningAt: '21:00' }
const KEY = 'athar:reminders'

export const loadReminders = (): ReminderSettings => {
  try { return { ...DEFAULT_REMINDERS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return DEFAULT_REMINDERS }
}
export const saveReminders = (s: ReminderSettings): void => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }

export const notifSupported = (): boolean => typeof Notification !== 'undefined'
export const notifPermission = (): NotificationPermission | 'unsupported' => (notifSupported() ? Notification.permission : 'unsupported')
export async function askPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notifSupported()) return 'unsupported'
  try { return await Notification.requestPermission() } catch { return Notification.permission }
}

export async function notify(title: string, body: string, tag: string): Promise<void> {
  if (notifPermission() !== 'granted') return
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
    if (reg) { await reg.showNotification(title, { body, tag, icon: `${import.meta.env.BASE_URL}icons/icon-192.png`, lang: 'ar', dir: 'rtl' }); return }
    new Notification(title, { body, tag, lang: 'ar', dir: 'rtl' })
  } catch { /* بعض المتصفحات تمنع الإنشاء المباشر */ }
}

export interface Due { tag: string; title: string; body: string }

/** يحسب ما يستحق الإرسال الآن. دالة نقية لتسهّل اختبارها؛ المُرسَل سابقًا يُمرَّر في fired. */
export function dueReminders(s: ReminderSettings, place: Place | null, now: Date, fired: Set<string>): Due[] {
  const out: Due[] = [], day = toISO(now)
  if (s.prayers && place) {
    const nowMin = nowMinutesAt(place.tz, now), t = dayMinutes(day, place)
    for (const p of PRAYERS) {
      const target = t[p.key as PrayerKey] - s.before, tag = `p-${p.key}-${day}`
      // نافذة 10 دقائق بعد الموعد حتى لا نفوّت تذكيرًا إن تأخر المؤقّت
      if (nowMin >= target && nowMin < target + 10 && !fired.has(tag))
        out.push({ tag, title: s.before ? `بقي ${s.before} دقيقة على ${p.label}` : `حان وقت ${p.label}`, body: 'خطوة صغيرة تترك أثرًا.' })
    }
  }
  if (s.evening) {
    const [h, m] = s.eveningAt.split(':').map(Number), target = h * 60 + m, nowMin = now.getHours() * 60 + now.getMinutes(), tag = `e-${day}`
    if (nowMin >= target && nowMin < target + 10 && !fired.has(tag)) out.push({ tag, title: 'مراجعة سريعة لليوم', body: 'سجّل ما أنجزته، وخطوة صغيرة الآن تكفي.' })
  }
  return out
}
