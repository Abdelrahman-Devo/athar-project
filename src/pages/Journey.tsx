import { useEffect, useState, type FormEvent } from 'react'
import { supabase, type Goal } from '../lib/supabase'

const SUGGESTED = ['المحافظة على الصلاة', 'قراءة القرآن', 'حفظ القرآن', 'أذكار الصباح والمساء', 'طلب العلم الشرعي', 'تحسين الأخلاق', 'التوبة وترك العادات السيئة', 'بناء عادات إيمانية جديدة']

export default function Journey() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [err, setErr] = useState('')
  const [title, setTitle] = useState('')

  const load = async () => {
    const { data, error } = await supabase.from('goals').select('*').order('created_at', { ascending: false })
    if (error) setErr('تعذر تحميل الأهداف'); else setGoals(data as Goal[])
  }
  useEffect(() => { load() }, [])

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const { data: u } = await supabase.auth.getUser()
    const days = Number(f.get('days'))
    const { error } = await supabase.from('goals').insert({
      user_id: u.user!.id, title: String(f.get('title')).trim(), description: String(f.get('description') ?? '') || null,
      target_days: days > 0 ? days : null, frequency: String(f.get('frequency'))
    })
    if (error) setErr('تعذر حفظ الهدف'); else { setTitle(''); e.currentTarget.reset(); load() }
  }
  const patch = async (id: string, p: Partial<Goal>) => { await supabase.from('goals').update(p).eq('id', id); load() }
  const remove = async (id: string) => { if (confirm('حذف هذا الهدف؟')) { await supabase.from('goals').delete().eq('id', id); load() } }

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">رحلتي</h1>
      {err && <p className="text-red-600" role="alert">{err}</p>}
      <form onSubmit={add} className="card grid gap-2">
        <input className="input" name="title" required value={title} onChange={e => setTitle(e.target.value)} placeholder="اسم الهدف" />
        <div className="flex flex-wrap gap-1">
          {SUGGESTED.map(s => <button type="button" key={s} onClick={() => setTitle(s)} className="text-xs px-2 py-1 rounded-full border" style={{ borderColor: 'var(--line)' }}>{s}</button>)}
        </div>
        <textarea className="input" name="description" placeholder="وصف مختصر (اختياري)" rows={2} />
        <div className="grid grid-cols-2 gap-2">
          <input className="input" name="days" type="number" min={1} placeholder="المدة بالأيام" />
          <select className="input" name="frequency"><option value="daily">يوميًا</option><option value="weekly">أسبوعيًا</option><option value="custom">مخصص</option></select>
        </div>
        <button className="btn">إضافة الهدف</button>
      </form>

      {goals.length === 0 && <p className="muted text-center">لم تضف أهدافًا بعد. ابدأ بهدف واحد صغير.</p>}
      {goals.map(g => (
        <div key={g.id} className="card grid gap-2">
          <div className="flex justify-between"><b>{g.title}</b>
            <span className="muted text-sm">{g.status === 'active' ? 'نشط' : g.status === 'paused' ? 'متوقف' : 'مكتمل'}</span></div>
          {g.description && <p className="muted text-sm">{g.description}</p>}
          <label className="text-sm muted">التقدم: {g.progress}%
            <input type="range" min={0} max={100} step={5} defaultValue={g.progress} className="w-full"
              onMouseUp={e => patch(g.id, { progress: Number((e.target as HTMLInputElement).value) })}
              onTouchEnd={e => patch(g.id, { progress: Number((e.target as HTMLInputElement).value) })}
              onKeyUp={e => patch(g.id, { progress: Number((e.target as HTMLInputElement).value) })} /></label>
          <div className="flex gap-2 text-sm">
            <button className="btn-ghost !py-1 !px-3" onClick={() => patch(g.id, { status: g.status === 'paused' ? 'active' : 'paused' })}>{g.status === 'paused' ? 'استئناف' : 'إيقاف'}</button>
            <button className="btn-ghost !py-1 !px-3" onClick={() => patch(g.id, { status: 'done', progress: 100 })}>تم</button>
            <button className="btn-ghost !py-1 !px-3" onClick={() => remove(g.id)}>حذف</button>
          </div>
        </div>
      ))}
    </div>
  )
}
