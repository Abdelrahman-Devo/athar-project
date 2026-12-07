import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, type Habit, type HabitLog } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { gregorianToday, hijriToday, todayISO } from '../lib/dates'

export default function Today() {
  const { profile } = useAuth()
  const [habits, setHabits] = useState<Habit[]>([])
  const [logs, setLogs] = useState<HabitLog[]>([])
  const [err, setErr] = useState('')
  const today = todayISO()
  const dow = new Date().getDay()

  const load = useCallback(async () => {
    const [h, l] = await Promise.all([
      supabase.from('habits').select('*').eq('is_active', true).order('created_at'),
      supabase.from('habit_logs').select('*').eq('log_date', today)
    ])
    if (h.error || l.error) { setErr('تعذر تحميل البيانات'); return }
    setHabits((h.data as Habit[]).filter(x => x.days_of_week.includes(dow)))
    setLogs(l.data as HabitLog[])
  }, [today, dow])
  useEffect(() => { load() }, [load])

  const countOf = (id: string) => logs.find(l => l.habit_id === id)?.count ?? 0
  const done = habits.filter(h => countOf(h.id) >= h.times_per_day)
  const pct = habits.length ? Math.round((done.length / habits.length) * 100) : 0

  async function bump(h: Habit) {
    const { data: u } = await supabase.auth.getUser()
    const next = Math.min(countOf(h.id) + 1, h.times_per_day)
    const { error } = await supabase.from('habit_logs').upsert(
      { user_id: u.user!.id, habit_id: h.id, log_date: today, count: next }, { onConflict: 'habit_id,log_date' })
    if (error) setErr('تعذر حفظ الإنجاز'); else load()
  }

  return (
    <div className="grid gap-4">
      <section>
        <p className="muted text-sm">{hijriToday()} · {gregorianToday()}</p>
        <h1 className="text-2xl font-bold mt-1">أهلًا {profile?.display_name}</h1>
      </section>
      {err && <p className="text-red-600" role="alert">{err}</p>}

      <section className="card">
        <div className="flex justify-between text-sm mb-2"><span>إنجاز اليوم</span><span>{done.length} من {habits.length}</span></div>
        <div className="h-2 rounded-full" style={{ background: 'var(--line)' }}>
          <div className="h-2 rounded-full transition-all" style={{ width: `${pct}%`, background: 'var(--brand-2)' }} />
        </div>
      </section>

      <section className="grid gap-2">
        <h2 className="font-bold">عادات اليوم</h2>
        {habits.length === 0 && (
          <div className="card text-center muted">لا توجد عادات لهذا اليوم. <Link to="/app/habits" className="underline">أضف عادة صغيرة</Link> تبدأ بها.</div>
        )}
        {habits.map(h => {
          const c = countOf(h.id), full = c >= h.times_per_day
          return (
            <div key={h.id} className="card flex items-center justify-between">
              <div><div className="font-semibold">{h.title}</div>
                <div className="muted text-sm">{c} / {h.times_per_day}</div></div>
              <button className={full ? 'btn-ghost' : 'btn'} disabled={full} onClick={() => bump(h)}>{full ? 'تم ✓' : 'سجّل'}</button>
            </div>
          )
        })}
      </section>
      <Link to="/app/journal" className="btn-ghost">+ إضافة إنجاز في سجل الأثر</Link>
    </div>
  )
}
