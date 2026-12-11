import { useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import { prettyDate } from '../core/dates'
import type { Season, SeasonPlan } from '../data/types'
import { Empty } from '../ui/kit'

export default function Seasons() {
  const { store } = useData()
  const seasons = useQuery(s => s.listSeasons())
  if (store.mode === 'local') return <Empty title="المواسم تحتاج حسابًا">المواسم (مثل رمضان وعشر ذي الحجة) تنشرها الإدارة من الخادم، وهي غير متاحة في الوضع المحلي.</Empty>
  if (seasons.loading) return <p className="muted">…</p>
  if (seasons.error) return <p className="msg-err" role="alert">{seasons.error}</p>
  if (!seasons.data?.length) return <Empty title="لا مواسم منشورة الآن">عندما تنشر الإدارة موسمًا ستجده هنا.</Empty>
  return <ul className="stack">{seasons.data.map(s => <SeasonCard key={s.id} s={s} />)}</ul>
}

function SeasonCard({ s }: { s: Season }) {
  const { store, bump } = useData()
  const plans = useQuery(x => x.listSeasonPlans(s.id), [s.id])
  const [msg, setMsg] = useState('')
  async function adopt(p: SeasonPlan) {
    setMsg('')
    try {
      const have = await store.listHabits(); let n = 0
      for (const h of p.suggestedHabits) {
        if (have.some(x => x.title === h.title)) continue
        await store.saveHabit({ title: h.title, category: h.category, days: [0, 1, 2, 3, 4, 5, 6], timesPerDay: h.timesPerDay || 1, unit: h.unit ?? '', step: 1, anchor: null, active: true, goalId: null }); n++
      }
      bump(); setMsg(n ? `أُضيفت ${n} عادات إلى قائمتك.` : 'عاداتك تحتوي هذه الخطة بالفعل.')
    } catch (e) { setMsg(e instanceof Error ? e.message : 'تعذرت الإضافة') }
  }
  return (
    <li className="panel stack">
      <h2>{s.title}</h2>
      {(s.startsOn || s.endsOn) && <small>{s.startsOn ? prettyDate(s.startsOn) : ''}{s.endsOn ? ` — ${prettyDate(s.endsOn)}` : ''}</small>}
      {s.intro && <p>{s.intro}</p>}
      {s.goals.length > 0 && <ul>{s.goals.map((g, i) => <li key={i}>• {g}</li>)}</ul>}
      {s.source && <small>المصدر: {s.source}</small>}
      {plans.data?.map(p => (
        <div key={p.id} className="stack"><b>{p.title}{p.durationDays ? ` · ${p.durationDays} يومًا` : ''}</b>
          {p.description && <p className="muted">{p.description}</p>}
          {p.source && <small>المصدر: {p.source}</small>}
          {p.suggestedHabits.length > 0 && <button className="btn ghost" onClick={() => void adopt(p)}>أضف عادات الخطة ({p.suggestedHabits.length})</button>}
        </div>
      ))}
      {msg && <p className="msg-ok" role="status">{msg}</p>}
    </li>
  )
}
