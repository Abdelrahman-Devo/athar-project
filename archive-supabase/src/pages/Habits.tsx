import { useEffect, useState, type FormEvent } from 'react'
import { supabase, type Habit } from '../lib/supabase'
import { DAYS_AR } from '../lib/dates'

export default function Habits() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6])
  const [err, setErr] = useState('')

  const load = async () => {
    const { data, error } = await supabase.from('habits').select('*').order('created_at', { ascending: false })
    if (error) setErr('تعذر التحميل'); else setHabits(data as Habit[])
  }
  useEffect(() => { load() }, [])

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (days.length === 0) { setErr('اختر يومًا واحدًا على الأقل'); return }
    const f = new FormData(e.currentTarget)
    const { data: u } = await supabase.auth.getUser()
    const { error } = await supabase.from('habits').insert({
      user_id: u.user!.id, title: String(f.get('title')).trim(), days_of_week: days, times_per_day: Number(f.get('times')) || 1
    })
    if (error) setErr('تعذر الحفظ'); else { setErr(''); e.currentTarget.reset(); load() }
  }
  const toggle = async (h: Habit) => { await supabase.from('habits').update({ is_active: !h.is_active }).eq('id', h.id); load() }
  const remove = async (id: string) => { if (confirm('حذف العادة وسجلها؟')) { await supabase.from('habits').delete().eq('id', id); load() } }

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">العادات</h1>
      <p className="muted text-sm">اختر ما يناسبك فقط؛ ليست كل العادات يومية.</p>
      {err && <p className="text-red-600" role="alert">{err}</p>}
      <form onSubmit={add} className="card grid gap-3">
        <input className="input" name="title" required placeholder="اسم العادة" />
        <div className="flex flex-wrap gap-1">
          {DAYS_AR.map((d, i) => (
            <button type="button" key={d} aria-pressed={days.includes(i)}
              onClick={() => setDays(p => p.includes(i) ? p.filter(x => x !== i) : [...p, i])}
              className="px-3 py-1 rounded-full border text-sm"
              style={{ borderColor: 'var(--line)', background: days.includes(i) ? 'var(--brand)' : 'transparent', color: days.includes(i) ? '#fff' : 'var(--fg)' }}>{d}</button>
          ))}
        </div>
        <label className="text-sm muted">عدد المرات في اليوم
          <input className="input mt-1" name="times" type="number" min={1} max={50} defaultValue={1} /></label>
        <button className="btn">إضافة العادة</button>
      </form>
      {habits.map(h => (
        <div key={h.id} className="card flex justify-between items-center" style={{ opacity: h.is_active ? 1 : .55 }}>
          <div><b>{h.title}</b><div className="muted text-sm">{h.days_of_week.length === 7 ? 'كل يوم' : h.days_of_week.map(d => DAYS_AR[d]).join('، ')} · {h.times_per_day}×</div></div>
          <div className="flex gap-2 text-sm">
            <button className="btn-ghost !py-1 !px-3" onClick={() => toggle(h)}>{h.is_active ? 'إيقاف' : 'تفعيل'}</button>
            <button className="btn-ghost !py-1 !px-3" onClick={() => remove(h.id)}>حذف</button>
          </div>
        </div>
      ))}
    </div>
  )
}
