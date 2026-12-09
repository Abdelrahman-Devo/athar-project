/**
 * حساب مواقيت الصلاة فلكيًا على الجهاز (بدون إنترنت ولا إرسال للموقع).
 * الخوارزمية هي المعروفة في PrayTimes.org. النتائج قد تختلف بدقائق قليلة عن التقويم الرسمي
 * لبلدك، فيُنصح بمطابقتها مع جهة الإفتاء أو مسجدك المحلي.
 */
import type { ISODate } from './dates'
import { fromISO } from './dates'

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export const PRAYERS: { key: PrayerKey; label: string }[] = [
  { key: 'fajr', label: 'الفجر' }, { key: 'dhuhr', label: 'الظهر' }, { key: 'asr', label: 'العصر' },
  { key: 'maghrib', label: 'المغرب' }, { key: 'isha', label: 'العشاء' }
]

export type MethodId = 'egypt' | 'mwl' | 'makkah' | 'karachi' | 'isna'
interface Method { label: string; fajr: number; isha: number; ishaAfterMaghribMin?: number }
export const METHODS: Record<MethodId, Method> = {
  egypt: { label: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
  mwl: { label: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
  makkah: { label: 'أم القرى (مكة المكرمة)', fajr: 18.5, isha: 0, ishaAfterMaghribMin: 90 },
  karachi: { label: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18, isha: 18 },
  isna: { label: 'أمريكا الشمالية (ISNA)', fajr: 15, isha: 15 }
}
export type AsrSchool = 'standard' | 'hanafi'

export interface Place { name: string; lat: number; lng: number; tz?: string; method: MethodId; asr: AsrSchool }

/** مدن شائعة. tz هو المنطقة الزمنية IANA، ويتولى المتصفح حساب التوقيت الصيفي. */
export const CITIES: Place[] = [
  { name: 'القاهرة', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo', method: 'egypt', asr: 'standard' },
  { name: 'الإسكندرية', lat: 31.2001, lng: 29.9187, tz: 'Africa/Cairo', method: 'egypt', asr: 'standard' },
  { name: 'الجيزة', lat: 30.0131, lng: 31.2089, tz: 'Africa/Cairo', method: 'egypt', asr: 'standard' },
  { name: 'أسوان', lat: 24.0889, lng: 32.8998, tz: 'Africa/Cairo', method: 'egypt', asr: 'standard' },
  { name: 'مكة المكرمة', lat: 21.3891, lng: 39.8579, tz: 'Asia/Riyadh', method: 'makkah', asr: 'standard' },
  { name: 'المدينة المنورة', lat: 24.5247, lng: 39.5692, tz: 'Asia/Riyadh', method: 'makkah', asr: 'standard' },
  { name: 'الرياض', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh', method: 'makkah', asr: 'standard' },
  { name: 'جدة', lat: 21.4858, lng: 39.1925, tz: 'Asia/Riyadh', method: 'makkah', asr: 'standard' },
  { name: 'دبي', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai', method: 'makkah', asr: 'standard' },
  { name: 'الدوحة', lat: 25.2854, lng: 51.531, tz: 'Asia/Qatar', method: 'makkah', asr: 'standard' },
  { name: 'الكويت', lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait', method: 'makkah', asr: 'standard' },
  { name: 'عمّان', lat: 31.9454, lng: 35.9284, tz: 'Asia/Amman', method: 'mwl', asr: 'standard' },
  { name: 'القدس', lat: 31.7683, lng: 35.2137, tz: 'Asia/Jerusalem', method: 'mwl', asr: 'standard' },
  { name: 'بيروت', lat: 33.8938, lng: 35.5018, tz: 'Asia/Beirut', method: 'mwl', asr: 'standard' },
  { name: 'دمشق', lat: 33.5138, lng: 36.2765, tz: 'Asia/Damascus', method: 'mwl', asr: 'standard' },
  { name: 'بغداد', lat: 33.3152, lng: 44.3661, tz: 'Asia/Baghdad', method: 'mwl', asr: 'standard' },
  { name: 'الخرطوم', lat: 15.5007, lng: 32.5599, tz: 'Africa/Khartoum', method: 'egypt', asr: 'standard' },
  { name: 'طرابلس', lat: 32.8872, lng: 13.1913, tz: 'Africa/Tripoli', method: 'mwl', asr: 'standard' },
  { name: 'تونس', lat: 36.8065, lng: 10.1815, tz: 'Africa/Tunis', method: 'mwl', asr: 'standard' },
  { name: 'الجزائر', lat: 36.7538, lng: 3.0588, tz: 'Africa/Algiers', method: 'mwl', asr: 'standard' },
  { name: 'الدار البيضاء', lat: 33.5731, lng: -7.5898, tz: 'Africa/Casablanca', method: 'mwl', asr: 'standard' },
  { name: 'إسطنبول', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul', method: 'mwl', asr: 'standard' },
  { name: 'لندن', lat: 51.5072, lng: -0.1276, tz: 'Europe/London', method: 'mwl', asr: 'standard' },
  { name: 'باريس', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris', method: 'mwl', asr: 'standard' },
  { name: 'نيويورك', lat: 40.7128, lng: -74.006, tz: 'America/New_York', method: 'isna', asr: 'standard' },
  { name: 'تورنتو', lat: 43.6532, lng: -79.3832, tz: 'America/Toronto', method: 'isna', asr: 'standard' },
  { name: 'كراتشي', lat: 24.8607, lng: 67.0011, tz: 'Asia/Karachi', method: 'karachi', asr: 'hanafi' },
  { name: 'كوالالمبور', lat: 3.139, lng: 101.6869, tz: 'Asia/Kuala_Lumpur', method: 'mwl', asr: 'standard' },
  { name: 'جاكرتا', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta', method: 'mwl', asr: 'standard' }
]

/** اختيار طريقة افتراضية معقولة من المنطقة الزمنية للجهاز. */
export function guessMethod(tz: string | undefined): MethodId {
  const z = tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  if (z === 'Africa/Cairo' || z === 'Africa/Khartoum') return 'egypt'
  if (/^Asia\/(Riyadh|Qatar|Kuwait|Dubai|Muscat|Bahrain|Aden)$/.test(z)) return 'makkah'
  if (z === 'Asia/Karachi') return 'karachi'
  if (z.startsWith('America/')) return 'isna'
  return 'mwl'
}

// ───────── الحساب الفلكي ─────────
const D2R = Math.PI / 180, R2D = 180 / Math.PI
const sin = (d: number) => Math.sin(d * D2R), cos = (d: number) => Math.cos(d * D2R), tan = (d: number) => Math.tan(d * D2R)
const asin = (x: number) => R2D * Math.asin(x), acos = (x: number) => R2D * Math.acos(x), atan2 = (y: number, x: number) => R2D * Math.atan2(y, x)
const arccot = (x: number) => R2D * Math.atan(1 / x)
const fix = (a: number, m: number) => { a -= m * Math.floor(a / m); return a < 0 ? a + m : a }
const fixAngle = (a: number) => fix(a, 360), fixHour = (a: number) => fix(a, 24)

function julian(y: number, m: number, d: number): number {
  if (m <= 2) { y -= 1; m += 12 }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4)
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5
}
function sunPosition(jd: number): { decl: number; eqt: number } {
  const D = jd - 2451545.0
  const g = fixAngle(357.529 + 0.98560028 * D), q = fixAngle(280.459 + 0.98564736 * D)
  const L = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g))
  const e = 23.439 - 0.00000036 * D
  const RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15)
  return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA }
}

/** فرق التوقيت بالساعات لمنطقة زمنية في تاريخ معيّن (يشمل التوقيت الصيفي). */
export function tzOffsetHours(tz: string | undefined, date: Date): number {
  if (!tz) return -date.getTimezoneOffset() / 60
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(date).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]))
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(date.getTime() / 1000) * 1000) / 3600000
  } catch { return -date.getTimezoneOffset() / 60 }
}

export type DayTimes = Record<PrayerKey | 'sunrise', number> // ساعات عشرية بتوقيت المكان

export function computeTimes(date: ISODate, p: Place): DayTimes {
  const d = fromISO(date), m = METHODS[p.method]
  const tz = tzOffsetHours(p.tz, new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12))
  const jd = julian(d.getFullYear(), d.getMonth() + 1, d.getDate()) - p.lng / (15 * 24)
  const midDay = (t: number) => fixHour(12 - sunPosition(jd + t).eqt)
  const sunAngleTime = (angle: number, t: number, ccw = false) => {
    const decl = sunPosition(jd + t).decl, noon = midDay(t)
    const v = acos((-sin(angle) - sin(decl) * sin(p.lat)) / (cos(decl) * cos(p.lat)))
    return noon + (ccw ? -v : v) / 15
  }
  const asrTime = (t: number) => {
    const decl = sunPosition(jd + t).decl
    return sunAngleTime(-arccot((p.asr === 'hanafi' ? 2 : 1) + tan(Math.abs(p.lat - decl))), t)
  }
  const rise = 0.833
  let fajr = sunAngleTime(m.fajr, 5 / 24, true), sunrise = sunAngleTime(rise, 6 / 24, true)
  const dhuhr = midDay(12 / 24), asr = asrTime(13 / 24), sunset = sunAngleTime(rise, 18 / 24)
  const maghrib = sunset
  let isha = m.ishaAfterMaghribMin ? maghrib + m.ishaAfterMaghribMin / 60 : sunAngleTime(m.isha, 18 / 24)

  // عروض عالية: إن لم تتحقق الزاوية نستخدم جزءًا من الليل
  const diff = (a: number, b: number) => fixHour(b - a)
  const night = diff(sunset, sunrise)
  const fd = (m.fajr / 60) * night, idf = (m.ishaAfterMaghribMin ? 0 : (m.isha / 60) * night)
  if (Number.isNaN(fajr) || diff(fajr, sunrise) > fd) fajr = sunrise - fd
  if (!m.ishaAfterMaghribMin && (Number.isNaN(isha) || diff(sunset, isha) > idf)) isha = sunset + idf

  const shift = tz - p.lng / 15
  const out = { fajr, sunrise, dhuhr, asr, maghrib, isha }
  const res = {} as DayTimes
  for (const k of Object.keys(out) as (keyof typeof out)[]) res[k] = fixHour(out[k] + shift)
  return res
}

export const toMinutes = (h: number): number => Math.round(h * 60) % 1440
export function fmtTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24, m = minutes % 60
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`
}

/** مواقيت اليوم كدقائق من منتصف الليل لكل صلاة. */
export function dayMinutes(date: ISODate, p: Place): Record<PrayerKey, number> & { sunrise: number } {
  const t = computeTimes(date, p)
  return { fajr: toMinutes(t.fajr), sunrise: toMinutes(t.sunrise), dhuhr: toMinutes(t.dhuhr), asr: toMinutes(t.asr), maghrib: toMinutes(t.maghrib), isha: toMinutes(t.isha) }
}

/** الصلاة القادمة بالنسبة لدقائق الآن (بتوقيت المكان). بعد العشاء تُحسب فجر الغد. */
export function nextPrayer(nowMin: number, today: Record<PrayerKey, number>, tomorrowFajr: number): { key: PrayerKey; in: number; tomorrow: boolean } {
  for (const { key } of PRAYERS) if (today[key] > nowMin) return { key, in: today[key] - nowMin, tomorrow: false }
  return { key: 'fajr', in: 1440 - nowMin + tomorrowFajr, tomorrow: true }
}

/** الدقيقة الحالية من اليوم بتوقيت المكان (لا بتوقيت الجهاز). */
export function nowMinutesAt(tz: string | undefined, now = new Date()): number {
  if (!tz) return now.getHours() * 60 + now.getMinutes()
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: 'numeric', minute: 'numeric' }).formatToParts(now).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]))
    return p.hour * 60 + p.minute
  } catch { return now.getHours() * 60 + now.getMinutes() }
}

export function fmtIn(min: number): string {
  const h = Math.floor(min / 60), m = min % 60
  return h ? `${h} س${m ? ` و${m} د` : ''}` : `${m} د`
}

// ───────── حفظ الموقع على الجهاز فقط ─────────
const KEY = 'athar:place'
export function loadPlace(): Place | null {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (o && typeof o.lat === 'number' && typeof o.lng === 'number' && o.method in METHODS) return o as Place
  } catch { /* ignore */ }
  return null
}
export function savePlace(p: Place | null): void {
  try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY) } catch { /* ignore */ }
}
