export type ISODate = string

const pad = (n: number) => String(n).padStart(2, '0')
export const toISO = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromISO = (s: ISODate): Date => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const todayISO = (): ISODate => toISO(new Date())
export const addDays = (s: ISODate, n: number): ISODate => { const d = fromISO(s); d.setDate(d.getDate() + n); return toISO(d) }
export const dayOfWeek = (s: ISODate): number => fromISO(s).getDay()
/** آخر n يوم ينتهي باليوم المعطى (الأقدم أولًا). */
export const lastDays = (n: number, end: ISODate = todayISO()): ISODate[] =>
  Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)))

export const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const DAY_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']

export const hijriLabel = (d = new Date()): string => {
  try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d) } catch { return '' }
}
export const gregorianLabel = (d = new Date()): string =>
  new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
export const prettyDate = (s: ISODate): string =>
  new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(fromISO(s))
