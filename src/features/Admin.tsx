import { useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import type { Season, SeasonInput, SeasonPlan, SeasonPlanInput } from '../data/types'
import { Chips, Field, Sheet } from '../ui/kit'

const blankSeason = (): SeasonInput => ({ title: '', intro: '', goals: [], source: '', startsOn: null, endsOn: null, status: 'draft' })
const lines = (t: string): string[] => t.split('\n').map(x => x.trim()).filter(Boolean)

export default function Admin() {
  const { store, bump } = useData()
  const profile = useQuery(s => s.getProfile())
  const seasons = useQuery(s => s.listSeasons(true))
  const [edit, setEdit] = useState<SeasonInput | null>(null)
  const [plansOf, setPlansOf] = useState<Season | null>(null)
  if (profile.loading) return <p className="muted">…</p>
  if (profile.data?.role !== 'admin' || !store.saveSeason) return <p className="note">هذه الصفحة للإدارة فقط. أما الصلاحية فتفرضها قاعدة البيانات لا الواجهة.</p>
  return (
    <>
      <p className="sub">أي محتوى ديني تنشره يلزمه مصدر. لا ينشر النظام شيئًا بلا مصدر.</p>
      <button className="btn primary" onClick={() => setEdit(blankSeason())}>موسم جديد</button>
      {seasons.error && <p className="msg-err" role="alert">{seasons.error}</p>}
      <ul className="cards gap">{seasons.data?.map(s => (
        <li key={s.id} className="row"><div className="grow"><b>{s.title}</b><small>{s.status === 'published' ? 'منشور' : 'مسودة'}</small></div>
          <button className="chip" onClick={() => setEdit(s)}>تعديل</button><button className="chip" onClick={() => setPlansOf(s)}>الخطط</button></li>
      ))}</ul>
      {edit && <SeasonSheet s={edit} onClose={() => setEdit(null)}
        onSave={async v => { await store.saveSeason!(v); bump(); setEdit(null) }}
        onDelete={edit.id ? async () => { await store.deleteSeason!(edit.id!); bump(); setEdit(null) } : undefined} />}
      {plansOf && <PlansSheet season={plansOf} onClose={() => setPlansOf(null)} />}
    </>
  )
}

function SeasonSheet({ s, onClose, onSave, onDelete }: { s: SeasonInput; onClose: () => void; onSave: (s: SeasonInput) => Promise<void>; onDelete?: () => Promise<void> }) {
  const [v, setV] = useState(s); const [goals, setGoals] = useState(s.goals.join('\n')); const [err, setErr] = useState('')
  const run = async (f: () => Promise<void>) => { setErr(''); try { await f() } catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ') } }
  const ok = v.title.trim() && (v.status === 'draft' || v.source.trim())
  return (
    <Sheet title={v.id ? 'تعديل الموسم' : 'موسم جديد'} onClose={onClose}>
      <form className="stack" onSubmit={e => { e.preventDefault(); if (ok) void run(() => onSave({ ...v, title: v.title.trim(), goals: lines(goals) })) }}>
        <Field label="العنوان"><input value={v.title} onChange={e => setV({ ...v, title: e.target.value })} required /></Field>
        <Field label="مقدمة"><textarea rows={3} value={v.intro} onChange={e => setV({ ...v, intro: e.target.value })} /></Field>
        <Field label="أهداف الموسم (سطر لكل هدف)"><textarea rows={3} value={goals} onChange={e => setGoals(e.target.value)} /></Field>
        <Field label="المصدر (إلزامي للنشر)"><input value={v.source} onChange={e => setV({ ...v, source: e.target.value })} /></Field>
        <div className="grid3"><Field label="يبدأ"><input type="date" value={v.startsOn ?? ''} onChange={e => setV({ ...v, startsOn: e.target.value || null })} /></Field>
          <Field label="ينتهي"><input type="date" value={v.endsOn ?? ''} onChange={e => setV({ ...v, endsOn: e.target.value || null })} /></Field></div>
        <Chips<'draft' | 'published'> label="الحالة" value={v.status} onChange={x => setV({ ...v, status: x })} options={[{ value: 'draft', label: 'مسودة' }, { value: 'published', label: 'منشور' }]} />
        {v.status === 'published' && !v.source.trim() && <p className="msg-err">أضف المصدر قبل النشر.</p>}
        {err && <p className="msg-err" role="alert">{err}</p>}
        <button className="btn primary block" disabled={!ok}>حفظ</button>
        {onDelete && <button type="button" className="btn danger block" onClick={() => { if (confirm('حذف الموسم وخططه؟')) void run(onDelete) }}>حذف</button>}
      </form>
    </Sheet>
  )
}

function PlansSheet({ season, onClose }: { season: Season; onClose: () => void }) {
  const { store, bump } = useData()
  const plans = useQuery(s => s.listSeasonPlans(season.id, true), [season.id])
  const [edit, setEdit] = useState<SeasonPlanInput | null>(null)
  return (
    <Sheet title={`خطط: ${season.title}`} onClose={onClose}>
      <div className="stack">
        <button className="btn primary" onClick={() => setEdit({ seasonId: season.id, title: '', description: '', durationDays: null, suggestedHabits: [], source: '', status: 'draft' })}>خطة جديدة</button>
        <ul className="cards">{plans.data?.map((p: SeasonPlan) => <li key={p.id} className="row"><div className="grow"><b>{p.title}</b><small>{p.status === 'published' ? 'منشورة' : 'مسودة'}</small></div><button className="chip" onClick={() => setEdit(p)}>تعديل</button></li>)}</ul>
        {edit && <PlanForm p={edit} onDone={() => { setEdit(null); bump() }} onSave={store.savePlan!} onDelete={edit.id ? () => store.deletePlan!(edit.id!) : undefined} />}
      </div>
    </Sheet>
  )
}

function PlanForm({ p, onDone, onSave, onDelete }: { p: SeasonPlanInput; onDone: () => void; onSave: (p: SeasonPlanInput) => Promise<unknown>; onDelete?: () => Promise<void> }) {
  const [v, setV] = useState(p)
  const [faith, setFaith] = useState(p.suggestedHabits.filter(h => h.category === 'faith').map(h => h.title).join('\n'))
  const [life, setLife] = useState(p.suggestedHabits.filter(h => h.category === 'life').map(h => h.title).join('\n'))
  const [err, setErr] = useState('')
  const ok = v.title.trim() && (v.status === 'draft' || v.source.trim())
  const run = async (f: () => Promise<unknown>) => { setErr(''); try { await f(); onDone() } catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ') } }
  return (
    <form className="stack panel" onSubmit={e => { e.preventDefault(); if (ok) void run(() => onSave({ ...v, suggestedHabits: [...lines(faith).map(t => ({ title: t, category: 'faith' as const, timesPerDay: 1 })), ...lines(life).map(t => ({ title: t, category: 'life' as const, timesPerDay: 1 }))] })) }}>
      <Field label="عنوان الخطة"><input value={v.title} onChange={e => setV({ ...v, title: e.target.value })} required /></Field>
      <Field label="وصف"><textarea rows={2} value={v.description} onChange={e => setV({ ...v, description: e.target.value })} /></Field>
      <Field label="المدة بالأيام"><input type="number" min={1} value={v.durationDays ?? ''} onChange={e => setV({ ...v, durationDays: Number(e.target.value) || null })} /></Field>
      <Field label="عادات إيمانية مقترحة (سطر لكل عادة)"><textarea rows={3} value={faith} onChange={e => setFaith(e.target.value)} /></Field>
      <Field label="عادات حياتية مقترحة"><textarea rows={2} value={life} onChange={e => setLife(e.target.value)} /></Field>
      <Field label="المصدر (إلزامي للنشر)"><input value={v.source} onChange={e => setV({ ...v, source: e.target.value })} /></Field>
      <Chips<'draft' | 'published'> label="الحالة" value={v.status} onChange={x => setV({ ...v, status: x })} options={[{ value: 'draft', label: 'مسودة' }, { value: 'published', label: 'منشورة' }]} />
      {err && <p className="msg-err" role="alert">{err}</p>}
      <button className="btn primary block" disabled={!ok}>حفظ الخطة</button>
      {onDelete && <button type="button" className="btn danger block" onClick={() => { if (confirm('حذف الخطة؟')) void run(onDelete) }}>حذف</button>}
    </form>
  )
}
