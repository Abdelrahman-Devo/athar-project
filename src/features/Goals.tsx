import { useMemo, useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import { DAY_SHORT, dayOfWeek, lastDays, todayISO } from '../core/dates'
import { rate, weekStats } from '../core/stats'
import { Chips, Empty, Field, Icon, Sheet } from '../ui/kit'
import type { Goal, GoalInput, GoalStatus } from '../data/types'
import { PRAYERS } from '../core/prayer'

const STATUS: Record<GoalStatus, string> = { active: 'نشط', paused: 'متوقف', done: 'مكتمل' }

export default function Goals() {
  const { store, bump } = useData()
  const days = useMemo(() => lastDays(7, todayISO()), [])
  const habits = useQuery(s => s.listHabits())
  const goals = useQuery(s => s.listGoals())
  const logs = useQuery(s => s.listLogs(days[0], days[6]))
  const prayerLogs = useQuery(s => s.listPrayerLogs(days[0], days[6]))
  const [edit, setEdit] = useState<GoalInput | null>(null)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)

  const weeks = useMemo(() => weekStats(habits.data ?? [], logs.data ?? [], days), [habits.data, logs.data, days])
  const prayerDone = (prayerLogs.data ?? []).length
  const overall = rate([...weeks, { due: 35, done: prayerDone }])

  return (
    <>
      <header className="page-head"><h1>رحلتي</h1>
        <button className="btn primary" onClick={() => setEdit({ title: '', note: '', status: 'active' })}><Icon name="plus" size={18} /> هدف</button></header>

      <section className="review">
        <h2 className="sec first">مراجعة الأسبوع</h2>
        <p className="review-rate"><b>{overall}%</b><span>من صلواتك وعاداتك هذا الأسبوع</span></p>
        <ul className="cards tight">
          {PRAYERS.map(p => {
            const cells = days.map(d => (prayerLogs.data ?? []).some(l => l.prayer === p.key && l.date === d))
            return (
              <li key={p.key} className="week-row">
                <div className="grow"><b>{p.label}</b><small>{cells.filter(Boolean).length} من 7</small></div>
                <div className="dots" aria-hidden="true">{cells.map((c, i) => <i key={i} className={c ? 'full' : 'miss'} title={DAY_SHORT[dayOfWeek(days[i])]} />)}</div>
              </li>
            )
          })}
        </ul>
        {weeks.length === 0 ? null : (
          <>
            <ul className="cards tight">
              {weeks.map(w => (
                <li key={w.habit.id} className="week-row">
                  <div className="grow"><b>{w.habit.title}</b><small>{w.done} من {w.due}</small></div>
                  <div className="dots" aria-hidden="true">{w.cells.map((c, i) => <i key={i} className={c} title={DAY_SHORT[dayOfWeek(days[i])]} />)}</div>
                </li>
              ))}
            </ul>
            <p className="legend"><i className="full" /> اكتملت <i className="part" /> جزئية <i className="miss" /> لم تُسجَّل</p>
          </>
        )}
        <form className="stack gap" onSubmit={e => { e.preventDefault(); if (note.trim()) void store.addJournal('reflection', `مراجعة الأسبوع: ${note.trim()}`).then(() => { setNote(''); setSaved(true); bump() }) }}>
          <label className="field"><span>ما الذي أعانك هذا الأسبوع؟ وما الذي تريد تغييره؟</span><textarea rows={3} value={note} maxLength={600} onChange={e => { setNote(e.target.value); setSaved(false) }} /></label>
          <button className="btn ghost" disabled={!note.trim()}>احفظ في سجل الأثر</button>
          {saved && <p className="msg-ok" role="status">حُفظت مراجعتك في السجل.</p>}
        </form>
      </section>

      <h2 className="sec">أهدافي</h2>
      {!goals.loading && !goals.data?.length ? <Empty title="لا توجد أهداف بعد">ابدأ بهدف واحد صغير.</Empty> : (
        <ul className="cards">
          {goals.data?.map(g => {
            const linked = weeks.filter(w => w.habit.goalId === g.id)
            return (
              <li key={g.id}><button className={`goal tap ${g.status === 'active' ? '' : 'off'}`} onClick={() => setEdit(g)}>
                <div className="row-between"><b>{g.title}</b><span className="tag mute">{STATUS[g.status]}</span></div>
                {g.note && <p className="note-text">{g.note}</p>}
                <div className="bar" aria-hidden="true"><i style={{ width: `${rate(linked)}%` }} /></div>
                <small>{linked.length ? `${rate(linked)}% هذا الأسبوع · ${linked.length} عادات` : 'اربط عادات بهذا الهدف من شاشة العادات'}</small>
              </button></li>
            )
          })}
        </ul>
      )}
      {edit && <GoalSheet goal={edit} onClose={() => setEdit(null)}
        onSave={async g => { await store.saveGoal(g); bump(); setEdit(null) }}
        onDelete={'id' in edit && edit.id ? async () => { await store.deleteGoal((edit as Goal).id); bump(); setEdit(null) } : undefined} />}
    </>
  )
}

function GoalSheet({ goal, onClose, onSave, onDelete }: { goal: GoalInput; onClose: () => void; onSave: (g: GoalInput) => Promise<void>; onDelete?: () => Promise<void> }) {
  const [g, setG] = useState<GoalInput>(goal)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function run(fn: () => Promise<void>) { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ'); setBusy(false) } }
  return (
    <Sheet title={g.id ? 'تعديل الهدف' : 'هدف جديد'} onClose={onClose}>
      <form className="stack" onSubmit={e => { e.preventDefault(); if (g.title.trim()) void run(() => onSave({ ...g, title: g.title.trim() })) }}>
        <Field label="اسم الهدف"><input value={g.title} onChange={e => setG({ ...g, title: e.target.value })} maxLength={80} required /></Field>
        <Field label="وصف مختصر (اختياري)"><textarea rows={3} value={g.note} onChange={e => setG({ ...g, note: e.target.value })} maxLength={400} /></Field>
        <div className="field"><span>الحالة</span>
          <Chips label="الحالة" value={g.status} onChange={v => setG({ ...g, status: v })} options={(Object.keys(STATUS) as GoalStatus[]).map(k => ({ value: k, label: STATUS[k] }))} /></div>
        {err && <p className="msg-err" role="alert">{err}</p>}
        <button className="btn primary block" disabled={busy || !g.title.trim()}>حفظ</button>
        {onDelete && <button type="button" className="btn danger block" disabled={busy} onClick={() => { if (confirm('حذف الهدف؟ عاداتك المرتبطة به ستبقى.')) void run(onDelete) }}>حذف الهدف</button>}
      </form>
    </Sheet>
  )
}
