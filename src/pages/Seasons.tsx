import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type Season = { id: string; title: string; intro: string | null; goals: string[]; starts_on: string | null; ends_on: string | null }
type Plan = { id: string; season_id: string; title: string; description: string | null; duration_days: number | null; suggested_habits: { title: string; times_per_day?: number }[] }

export default function Seasons() {
  const [seasons, setSeasons] = useState<Season[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [msg, setMsg] = useState('')

  useEffect(() => {
    (async () => {
      const [s, p] = await Promise.all([
        supabase.from('seasons').select('*').eq('status', 'published').order('starts_on'),
        supabase.from('season_plans').select('*').eq('status', 'published')
      ])
      if (s.error || p.error) { setMsg('تعذر التحميل'); return }
      setSeasons(s.data as Season[]); setPlans(p.data as Plan[])
    })()
  }, [])

  // Copies the plan's suggested habits into the user's own habits; the user can edit or delete them freely.
  async function adopt(p: Plan) {
    const { data: u } = await supabase.auth.getUser()
    if (!p.suggested_habits.length) { setMsg('هذه الخطة لا تحتوي عادات مقترحة'); return }
    const { error } = await supabase.from('habits').insert(
      p.suggested_habits.map(h => ({ user_id: u.user!.id, title: h.title, times_per_day: h.times_per_day ?? 1 })))
    setMsg(error ? 'تعذر إضافة العادات' : 'أُضيفت العادات إلى قائمتك، وتستطيع تعديلها كما تشاء')
  }

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">المواسم الإيمانية</h1>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      {seasons.length === 0 && <p className="muted text-center">لم تُنشر مواسم بعد.</p>}
      {seasons.map(s => (
        <section key={s.id} className="card grid gap-2">
          <h2 className="font-bold text-lg">{s.title}</h2>
          {s.intro && <p className="muted leading-7">{s.intro}</p>}
          {s.goals.length > 0 && <ul className="list-disc pr-5 text-sm">{s.goals.map(g => <li key={g}>{g}</li>)}</ul>}
          {plans.filter(p => p.season_id === s.id).map(p => (
            <div key={p.id} className="border-t pt-2" style={{ borderColor: 'var(--line)' }}>
              <b>{p.title}</b>{p.duration_days ? <span className="muted text-sm"> · {p.duration_days} يومًا</span> : null}
              {p.description && <p className="muted text-sm">{p.description}</p>}
              <button className="btn !py-1 !px-3 mt-2 text-sm" onClick={() => adopt(p)}>أضف عادات الخطة</button>
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}
