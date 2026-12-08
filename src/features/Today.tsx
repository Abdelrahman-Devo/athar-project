import { useMemo, useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import { addDays, DAY_SHORT, dayOfWeek, gregorianLabel, hijriLabel, lastDays, todayISO } from '../core/dates'
import { countMap, countOf, isDue } from '../core/stats'
import { Icon, cssVar, Empty } from '../ui/kit'
import { Link } from '../core/router'
import type { Habit } from '../data/types'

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
  const profile = useQuery(s => s.getProfile())
  const [pending, setPending] = useState<Record<string, number>>({}) // تحديث فوري قبل رجوع الخادم
  const [err, setErr] = useState('')

  const cm = useMemo(() => countMap(logs.data ?? []), [logs.data])
  const count = (h: Habit): number => pending[h.id] ?? countOf(cm, h.id, today)
  const due = (habits.data ?? []).filter(h => isDue(h, today))
  const done = due.filter(h => count(h) >= h.timesPerDay).length
  const pct = due.length ? Math.round(done / due.length * 100) : 0

  const recent = (logs.data ?? []).some(l => l.date >= addDays(today, -2))
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'صباح الخير' : hour < 18 ? 'نهارك سعيد' : 'مساء الخير'
  const name = profile.data?.displayName

  async function tap(h: Habit) {
    const c = count(h)
    const next = c >= h.timesPerDay ? c - 1 : c + 1 // الضغط على المكتمل يتراجع خطوة
    setPending(p => ({ ...p, [h.id]: next })); setErr('')
    try { await store.setLogCount(h.id, today, next); bump() }
    catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ') }
    finally { setPending(p => { const n = { ...p }; delete n[h.id]; return n }) }
  }

  const msg = !due.length ? 'ابدأ بعادة صغيرة تناسبك.' : pick(done === due.length ? MSG.all : done ? MSG.part : MSG.none)
  return (
    <>
      <section className="sky" style={cssVar('--p', pct / 100)}>
        <Print lit={Math.round(pct / 100 * RINGS)} />
        <div className="sky-body">
          <p className="date">{hijriLabel()} · {gregorianLabel()}</p>
          <h1>{hello}{name ? ` يا ${name}` : ''}</h1>
          <p className="msg">{msg}</p>
          {due.length > 0 && <p className="big"><b>{done}</b><span> من {due.length}</span></p>}
        </div>
      </section>

      {!recent && (habits.data?.length ?? 0) > 0 && <p className="note">تقدر تبدأ من جديد، وخطوة صغيرة النهارده أفضل من انتظار الوقت المثالي.</p>}

      <h2 className="sec">أسبوعك</h2>
      <div className="week-strip" aria-label="نشاط آخر سبعة أيام">
        {days.map(d => {
          const any = (logs.data ?? []).some(l => l.date === d && l.count > 0) || (d === today && done > 0)
          return <div key={d} className={d === today ? 'now' : ''}><i className={any ? 'f' : ''}>{any && <Icon name="check" size={16} />}</i><span>{DAY_SHORT[dayOfWeek(d)]}</span></div>
        })}
      </div>

      <h2 className="sec">عادات اليوم</h2>
      {err && <p className="msg-err" role="alert">{err}</p>}
      {habits.loading ? <p className="muted">…</p> : due.length === 0 ? (
        <Empty title="لا توجد عادات لهذا اليوم"><Link to="/habits" className="link">أضف عادة صغيرة</Link></Empty>
      ) : (
        <ul className="cards">
          {due.map(h => {
            const c = count(h), full = c >= h.timesPerDay
            return (
              <li key={h.id} className={`row ${full ? 'done' : ''}`}>
                <button className={`check ${full ? 'on' : ''}`} onClick={() => void tap(h)} aria-label={`${h.title}: ${c} من ${h.timesPerDay}`}>
                  {full ? <Icon name="check" size={24} /> : h.timesPerDay > 1 ? <span>{c}/{h.timesPerDay}</span> : null}
                </button>
                <div className="grow"><b>{h.title}</b>{h.timesPerDay > 1 && <small>{c} من {h.timesPerDay}</small>}</div>
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/journal" className="btn ghost block gap">دوّن إنجازًا أو تأملًا</Link>
    </>
  )
}
