import { addDays, dayOfWeek, fromISO, type ISODate } from './dates'

export interface HijriDate { day: number; month: number; year: number }
const fmt = (() => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }) } catch { return null } })()

/** التاريخ الهجري (أم القرى) ليوم ميلادي. يرجع null إن لم يدعمه المتصفح. */
export function hijriOf(date: ISODate): HijriDate | null {
  if (!fmt) return null
  const p = Object.fromEntries(fmt.formatToParts(fromISO(date)).filter(x => x.type !== 'literal').map(x => [x.type, parseInt(x.value, 10)]))
  return p.day && p.month ? { day: p.day, month: p.month, year: p.year } : null
}

export interface Occasion { key: string; title: string; note: string; kind: 'sunnah-fast' | 'event' }

/**
 * مناسبات اليوم. التقويم الهجري هنا حسابي (أم القرى) وقد يختلف يومًا عن رؤية الهلال في بلدك،
 * فكل التواريخ تقريبية. الأحكام (استحباب الصيام) متفق عليها في عمومها، وللتفاصيل راجع جهة الإفتاء.
 */
export function occasionsOn(date: ISODate): Occasion[] {
  const out: Occasion[] = []
  const dow = dayOfWeek(date), h = hijriOf(date)
  if (h) {
    const { day, month } = h
    if (month === 9 && day === 1) out.push({ key: 'ramadan', title: 'بداية رمضان', note: 'قد يختلف يومًا بحسب رؤية الهلال.', kind: 'event' })
    if (month === 10 && day === 1) out.push({ key: 'fitr', title: 'عيد الفطر', note: 'يوم عيد، ولا يُصام.', kind: 'event' })
    if (month === 12 && day === 9) out.push({ key: 'arafah', title: 'يوم عرفة', note: 'صيامه مستحب لغير الحاج.', kind: 'sunnah-fast' })
    if (month === 12 && day === 10) out.push({ key: 'adha', title: 'عيد الأضحى', note: 'يوم عيد، ولا يُصام.', kind: 'event' })
    if (month === 1 && day === 9) out.push({ key: 'tasua', title: 'تاسوعاء', note: 'يُستحب صيامه مع عاشوراء.', kind: 'sunnah-fast' })
    if (month === 1 && day === 10) out.push({ key: 'ashura', title: 'عاشوراء', note: 'صيامه مستحب.', kind: 'sunnah-fast' })
    if (day >= 13 && day <= 15 && month !== 12) out.push({ key: 'white', title: 'من الأيام البيض', note: 'الثالث عشر وما بعده حتى الخامس عشر من كل شهر هجري.', kind: 'sunnah-fast' })
  }
  if (dow === 1 || dow === 4) out.push({ key: 'monthu', title: dow === 1 ? 'يوم الاثنين' : 'يوم الخميس', note: 'من الأيام المعروف صيامها تطوعًا كل أسبوع.', kind: 'sunnah-fast' })
  return out
}

/** المناسبات القادمة في الأيام الـ n التالية، دون تكرار الاثنين والخميس. */
export function upcoming(from: ISODate, n = 30): { date: ISODate; occ: Occasion }[] {
  const res: { date: ISODate; occ: Occasion }[] = []
  for (let i = 0; i < n; i++) {
    const d = addDays(from, i)
    for (const occ of occasionsOn(d)) {
      if (occ.key === 'monthu') continue
      if (occ.key === 'white' && hijriOf(d)?.day !== 13) continue // نعرض بداية الأيام البيض فقط
      res.push({ date: d, occ })
    }
  }
  return res
}
