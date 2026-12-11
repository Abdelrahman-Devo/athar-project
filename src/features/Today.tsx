import { useMemo, useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import { addDays, DAY_SHORT, dayOfWeek, gregorianLabel, hijriLabel, lastDays, todayISO } from '../core/dates'
import { countMap, countOf, isDue } from '../core/stats'
import { Icon, cssVar, Empty } from '../ui/kit'
import { Link } from '../core/router'
import { CATEGORY_LABEL, type Habit, type HabitCategory } from '../data/types'
import { PRAYERS, type PrayerKey } from '../core/prayer'
import { PrayerCard } from './Prayers'
import { occasionsOn } from '../core/hijri'
import { anchorLabel, isNumeric } from './Habits'

const MSG = {
  none: ['يوم جديد، أثر جديد.', 'خطوة صغيرة الآن تكفي لتبدأ.', 'ابدأ بأيسر عادة عندك.'],
  part: ['بدأت، وهذا أهم ما في الأمر.', 'كمّل، الباقي قليل.', 'كل خطوة تسجّلها لها أثر.'],
  all: ['أتممت عادات اليوم. تقبّل الله منك.', 'يوم موفّق، وأثرك يكبر.']
}
const pick = (a: string[]) => a[new Date().getDate() % a.length]
const RINGS = 11

function Print({ lit }: { lit: number }) {
  return (
    <svg className="print" viewBox="0 0 120 156" aria-hidden="true">
      {Array.from({ length: RINGS }, (_, i) => (
        <ellipse key={i} className={i < lit ? 'ridge lit' : 'ridge'} cx="60" cy="78" rx={7 + i * 5.1} ry={9 + i * 6.3}
          pathLength={100} strokeDasharray={`${86 - (i % 3) * 6} 14`} strokeDashoffset={(i * 23) % 100} />
      ))}
    </svg>
  )
}

export default function Today() {
  const { store, bump } = useData()
  const today = todayISO()
  const days = useMemo(() => lastDays(7, today), [today])
  const habits = useQuery(s => s.listHabits())
  const logs = useQuery(s => s.listLogs(days[0], today), [today])
  const prayerLogs = useQuery(s => s.listPrayerLogs(days[0], today), [today])
  const profile = useQuery(s => s.getProfile())
  const [pendingP, setPendingP] = useState<Partial<Record<PrayerKey, boolean>>>({})
  const [pending, setPending] = useState<Record<string, number>>({}) // تحديث فوري قبل رجوع الخادم
  const [err, setErr] = useState('')

  const cm = useMemo(() => countMap(logs.data ?? []), [logs.data])
  const count = (h: Habit): number => pending[h.id] ?? countOf(cm, h.id, today)
  const due = (habits.data ?? []).filter(h => isDue(h, today))
  const habitsDone = due.filter(h => count(h) >= h.timesPerDay).length
  const prayersDone = PRAYERS.filter(p => pendingP[p.key] ?? (prayerLogs.data ?? []).some(l => l.prayer === p.key && l.date === today)).length
  const total = due.length + PRAYERS.length // الصلوات الخمس أساس كل يوم
  const done = habitsDone + prayersDone
  const pct = Math.round(done / total * 100)

  const recent = (logs.data ?? []).some(l => l.date >= addDays(today, -2)) || (prayerLogs.data ?? []).some(l => l.date >= addDays(today, -2))
  // رسالة «ابدأ من جديد» لمن مضى على عاداته أكثر من ثلاثة أيام دون تسجيل، لا لمن بدأ للتو
  const established = (habits.data ?? []).some(h => Date.now() - Date.parse(h.createdAt) > 3 * 86400000)
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'صباح الخير' : hour < 18 ? 'نهارك سعيد' : 'مساء الخير'
  const name = profile.data?.displayName

  async function tap(h: Habit) {
    const c = count(h)
    const st = h.step || 1
    const next = c >= h.timesPerDay ? Math.max(0, c - st) : Math.min(h.timesPerDay, c + st) // الضغط على المكتمل يتراجع خطوة
    setPending(p => ({ ...p, [h.id]: next })); setErr('')
    try { await store.setLogCount(h.id, today, next); bump() }
    catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ') }
    finally { setPending(p => { const n = { ...p }; delete n[h.id]; return n }) }
  }

  async function undo(h: Habit) {
    const next = Math.max(0, count(h) - (h.step || 1))
    setPending(p => ({ ...p, [h.id]: next })); setErr('')
    try { await store.setLogCount(h.id, today, next); bump() }
    catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ') }
    finally { setPending(p => { const n = { ...p }; delete n[h.id]; return n }) }
  }

  async function togglePrayer(k: PrayerKey, value: boolean) {
    setPendingP(p => ({ ...p, [k]: value })); setErr('')
    try { await store.setPrayer(k, today, value); bump() }
    catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ') }
    finally { setPendingP(p => { const n = { ...p }; delete n[k]; return n }) }
  }

  const msg = pick(done === total ? MSG.all : done ? MSG.part : MSG.none)
  return (
    <>
      <section className="sky" style={cssVar('--p', pct / 100)}>
        <Print lit={Math.round(pct / 100 * RINGS)} />
        <div className="sky-body">
          <p className="date">{hijriLabel()} · {gregorianLabel()}</p>
          <h1>{hello}{name ? ` يا ${name}` : ''}</h1>
          <p className="msg">{msg}</p>
          <p className="big"><b>{done}</b><span> من {total}</span></p>
        </div>
      </section>

      {!recent && established && <p className="note">تقدر تبدأ من جديد، وخطوة صغيرة النهارده أفضل من انتظار الوقت المثالي.</p>}

      {occasionsOn(today).filter(o => o.key !== 'monthu').map(o => <p key={o.key} className="note"><b>{o.title}</b> — {o.note} <Link to="/more/occasions" className="link">المناسبات</Link></p>)}

      <PrayerCard date={today} logs={prayerLogs.data ?? []} pending={pendingP} onToggle={(k, v) => void togglePrayer(k, v)} />

      <h2 className="sec">أسبوعك</h2>
      <div className="week-strip" aria-label="نشاط آخر سبعة أيام">
        {days.map(d => {
          const any = (logs.data ?? []).some(l => l.date === d && l.count > 0) || (prayerLogs.data ?? []).some(l => l.date === d) || (d === today && done > 0)
          return <div key={d} className={d === today ? 'now' : ''}><i className={any ? 'f' : ''}>{any && <Icon name="check" size={16} />}</i><span>{DAY_SHORT[dayOfWeek(d)]}</span></div>
        })}
      </div>

      {err && <p className="msg-err" role="alert">{err}</p>}
      {habits.loading ? <p className="muted">…</p> : due.length === 0 ? (
        <>
          <h2 className="sec">عادات اليوم</h2>
          <Empty title="لا توجد عادات أخرى لهذا اليوم"><Link to="/habits" className="link">أضف عادة صغيرة</Link></Empty>
        </>
      ) : (['faith', 'life'] as HabitCategory[]).map(cat => {
        const rank = (h: Habit) => (h.anchor ? PRAYERS.findIndex(p => p.key === h.anchor) : 99)
        const items = due.filter(h => h.category === cat).sort((a, b) => rank(a) - rank(b))
        if (!items.length) return null
        return (
          <div key={cat}>
            <h2 className="sec">{CATEGORY_LABEL[cat]}</h2>
            <ul className="cards">
              {items.map(h => {
                const c = count(h), full = c >= h.timesPerDay, num = isNumeric(h)
                return (
                  <li key={h.id} className={`row ${full ? 'done' : ''}`}>
                    <button className={`check ${full ? 'on' : ''}`} onClick={() => void tap(h)} aria-label={`${h.title}: ${c} من ${h.timesPerDay}${h.unit ? ' ' + h.unit : ''}`}>
                      {full ? <Icon name="check" size={24} /> : num ? <Icon name="plus" size={22} /> : h.timesPerDay > 1 ? <span>{c}/{h.timesPerDay}</span> : null}
                    </button>
                    <div className="grow"><b>{h.title}</b>
                      {(num || h.timesPerDay > 1) && <small>{c} من {h.timesPerDay}{num ? ` ${h.unit}` : ''}</small>}
                      {num && <div className="bar" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.round(c / h.timesPerDay * 100))}%` }} /></div>}</div>
                    {h.anchor && <span className="tag mute">{anchorLabel(h.anchor)}</span>}
                    {num && c > 0 && <button className="icon-btn" aria-label={`تقليل ${h.title}`} onClick={() => void undo(h)}><Icon name="minus" size={18} /></button>}
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      <Link to="/journal" className="btn ghost block gap">دوّن إنجازًا أو تأملًا</Link>
    </>
  )
}
