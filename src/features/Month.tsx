import { useMemo } from 'react'
import { useQuery } from '../data/DataContext'
import { addDays, lastDays, todayISO } from '../core/dates'
import { rate, weekStats } from '../core/stats'

export default function Month() {
  const today = todayISO()
  const cur = useMemo(() => lastDays(30, today), [today])
  const prevEnd = addDays(cur[0], -1)
  const prev = useMemo(() => lastDays(30, prevEnd), [prevEnd])
  const habits = useQuery(s => s.listHabits())
  const logs = useQuery(s => s.listLogs(prev[0], today))
  const prayers = useQuery(s => s.listPrayerLogs(prev[0], today))
  if (habits.loading || logs.loading || prayers.loading) return <p className="muted">…</p>
  const L = logs.data ?? [], P = prayers.data ?? [], H = habits.data ?? []
  const inRange = (d: string, r: string[]) => d >= r[0] && d <= r[r.length - 1]
  const pc = P.filter(p => inRange(p.date, cur)).length, pp = P.filter(p => inRange(p.date, prev)).length
  const active = cur.filter(d => L.some(l => l.date === d && l.count > 0) || P.some(p => p.date === d)).length
  const ws = weekStats(H, L.filter(l => inRange(l.date, cur)), cur)
  const wp = weekStats(H, L.filter(l => inRange(l.date, prev)), prev)
  const r1 = rate(ws), r0 = rate(wp)
  const diff = pc - pp
  return (
    <>
      <p className="sub">آخر 30 يومًا، تقارن فيها نفسك بنفسك فقط.</p>
      <section className="panel stack">
        <p><span className="big-num">{active}</span> <span className="muted">يومًا فيه أثر من 30</span></p>
        <p><b>{pc}</b> <span className="muted">صلاة من 150 سجّلتها</span></p>
        {H.length > 0 && <p><b>{r1}%</b> <span className="muted">من عاداتك المجدولة</span></p>}
        <p className="muted">{pp === 0 && r0 === 0 ? 'هذا أول شهر لك في أثر، وهو بداية طيبة.' : diff > 0 ? `سجّلت ${diff} صلاة أكثر من الشهر السابق.` : diff < 0 ? 'الشهر الماضي كان أخفّ عليك. ابدأ من جديد بخطوة صغيرة، فلا حاجة لانتظار وقت مثالي.' : 'ثبات جميل على نفس الإيقاع.'}</p>
      </section>
      {ws.length > 0 && <>
        <h2 className="sec">عاداتك</h2>
        <ul className="cards tight">{ws.map(w => <li key={w.habit.id} className="week-row"><div className="grow"><b>{w.habit.title}</b><small>{w.done} من {w.due} يومًا</small></div></li>)}</ul>
      </>}
    </>
  )
}
