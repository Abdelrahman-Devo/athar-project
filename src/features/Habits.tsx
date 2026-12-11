import { useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import { DAY_NAMES } from '../core/dates'
import { Chips, Empty, Field, Icon, Sheet } from '../ui/kit'
import { PRAYERS, type PrayerKey } from '../core/prayer'
import { CATEGORY_LABEL, type Habit, type HabitCategory, type HabitInput } from '../data/types'

const ALL = [0, 1, 2, 3, 4, 5, 6]
export const FAITH_IDEAS = ['ورد القرآن اليومي', 'أذكار الصباح', 'أذكار المساء', 'ركعتا الضحى', 'قيام الليل', 'الاستغفار', 'صدقة صغيرة', 'قراءة أو سماع درس علم']
export const LIFE_IDEAS = ['شرب الماء', 'المشي أو الرياضة', 'النوم مبكرًا', 'القراءة', 'تعلّم شيء جديد', 'ترتيب المكان', 'التواصل مع الأهل', 'وقت بدون شاشة']
const blank = (): HabitInput => ({ title: '', category: 'faith', days: ALL, timesPerDay: 1, unit: '', step: 1, anchor: null, active: true, goalId: null })
export const anchorLabel = (a: PrayerKey | null): string => (a ? `بعد ${PRAYERS.find(p => p.key === a)?.label}` : '')
export const isNumeric = (h: { unit: string }): boolean => h.unit.trim() !== ''
const schedule = (h: Habit) => [
  h.days.length === 7 ? 'كل يوم' : h.days.map(d => DAY_NAMES[d]).join('، '),
  isNumeric(h) ? `${h.timesPerDay} ${h.unit}` : h.timesPerDay > 1 ? `${h.timesPerDay} مرات` : '',
  anchorLabel(h.anchor)
].filter(Boolean).join(' · ')

export default function Habits() {
  const { store, bump } = useData()
  const habits = useQuery(s => s.listHabits())
  const goals = useQuery(s => s.listGoals())
  const [edit, setEdit] = useState<HabitInput | null>(null)
  const goalName = (id: string | null) => goals.data?.find(g => g.id === id)?.title

  return (
    <>
      <header className="page-head"><h1>العادات</h1>
        <button className="btn primary" onClick={() => setEdit(blank())}><Icon name="plus" size={18} /> عادة</button></header>
      <p className="sub">اختر ما يناسبك فقط، فليست كل العادات يومية.</p>
      {habits.error && <p className="msg-err" role="alert">{habits.error}</p>}
      <p className="muted small">الصلوات الخمس موجودة دائمًا في شاشة «اليوم»، وهنا عاداتك الإضافية.</p>
      {!habits.loading && !habits.data?.length ? <Empty title="لا توجد عادات بعد">ابدأ بعادة واحدة صغيرة تستطيع الالتزام بها.</Empty> : (['faith', 'life'] as HabitCategory[]).map(cat => {
        const items = habits.data?.filter(h => h.category === cat) ?? []
        if (!items.length) return null
        return (
          <div key={cat}><h2 className="sec">{CATEGORY_LABEL[cat]}</h2>
            <ul className="cards">
              {items.map(h => (
                <li key={h.id}><button className={`row tap ${h.active ? '' : 'off'}`} onClick={() => setEdit(h)}>
                  <div className="grow"><b>{h.title}</b><small>{schedule(h)}</small></div>
                  {goalName(h.goalId) && <span className="tag">{goalName(h.goalId)}</span>}
                  {!h.active && <span className="tag mute">متوقفة</span>}
                </button></li>
              ))}
            </ul></div>
        )
      })}
      {edit && <HabitSheet habit={edit} goals={goals.data ?? []} onClose={() => setEdit(null)}
        onSave={async h => { await store.saveHabit(h); bump(); setEdit(null) }}
        onDelete={edit.id ? async () => { await store.deleteHabit(edit.id!); bump(); setEdit(null) } : undefined} />}
    </>
  )
}

function HabitSheet({ habit, goals, onClose, onSave, onDelete }: {
  habit: HabitInput; goals: { id: string; title: string }[]; onClose: () => void
  onSave: (h: HabitInput) => Promise<void>; onDelete?: () => Promise<void>
}) {
  const [h, setH] = useState<HabitInput>(habit)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const valid = h.title.trim().length > 0 && h.days.length > 0 && (!isNumeric(h) || h.unit.trim().length > 0)

  async function run(fn: () => Promise<void>) { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ'); setBusy(false) } }
  return (
    <Sheet title={h.id ? 'تعديل العادة' : 'عادة جديدة'} onClose={onClose}>
      <form className="stack" onSubmit={e => { e.preventDefault(); if (valid) void run(() => onSave({ ...h, title: h.title.trim() })) }}>
        <div className="field"><span>النوع</span>
          <Chips<HabitCategory> label="النوع" value={h.category} onChange={v => setH({ ...h, category: v })} options={[{ value: 'faith', label: CATEGORY_LABEL.faith }, { value: 'life', label: CATEGORY_LABEL.life }]} /></div>
        <Field label="اسم العادة"><input value={h.title} onChange={e => setH({ ...h, title: e.target.value })} maxLength={80} required /></Field>
        {!h.id && <div className="chips" aria-label="أفكار">{(h.category === 'faith' ? FAITH_IDEAS : LIFE_IDEAS).map(t => <button key={t} type="button" className="chip" onClick={() => setH({ ...h, title: t })}>{t}</button>)}</div>}
        <div className="field"><span>الأيام</span>
          <Chips multi label="الأيام" options={ALL.map(d => ({ value: d, label: DAY_NAMES[d] }))} value={h.days}
            onChange={d => setH({ ...h, days: h.days.includes(d) ? h.days.filter(x => x !== d) : [...h.days, d].sort() })} /></div>
        <label className="switch"><input type="checkbox" checked={isNumeric(h)} onChange={e => setH(e.target.checked ? { ...h, unit: 'كوب', step: 1, timesPerDay: 8 } : { ...h, unit: '', step: 1, timesPerDay: 1 })} /><span>عادة بكمية (ماء، دقائق، صفحات…)</span></label>
        {isNumeric(h) ? (
          <div className="grid3">
            <Field label="الهدف اليومي"><input type="number" inputMode="numeric" min={1} max={100000} value={h.timesPerDay} onChange={e => setH({ ...h, timesPerDay: Math.max(1, Math.min(100000, Number(e.target.value) || 1)) })} /></Field>
            <Field label="الوحدة"><input value={h.unit} maxLength={12} onChange={e => setH({ ...h, unit: e.target.value })} /></Field>
            <Field label="الزيادة بكل نقرة"><input type="number" inputMode="numeric" min={1} max={10000} value={h.step} onChange={e => setH({ ...h, step: Math.max(1, Math.min(10000, Number(e.target.value) || 1)) })} /></Field>
          </div>
        ) : (
          <div className="field"><span>عدد المرات في اليوم</span>
            <div className="stepper">
              <button type="button" className="icon-btn" onClick={() => setH({ ...h, timesPerDay: Math.max(1, h.timesPerDay - 1) })} aria-label="أقل"><Icon name="minus" /></button>
              <b>{h.timesPerDay}</b>
              <button type="button" className="icon-btn" onClick={() => setH({ ...h, timesPerDay: Math.min(20, h.timesPerDay + 1) })} aria-label="أكثر"><Icon name="plus" /></button>
            </div></div>
        )}
        <Field label="اربطها بصلاة" hint="تظهر في اليوم بعد الصلاة التي تختارها، فيسهل تذكّرها.">
          <select value={h.anchor ?? ''} onChange={e => setH({ ...h, anchor: (e.target.value || null) as PrayerKey | null })}><option value="">بدون</option>{PRAYERS.map(p => <option key={p.key} value={p.key}>بعد {p.label}</option>)}</select></Field>
        {goals.length > 0 && <Field label="مرتبطة بهدف">
          <select value={h.goalId ?? ''} onChange={e => setH({ ...h, goalId: e.target.value || null })}><option value="">بدون</option>{goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select></Field>}
        {h.id && <label className="switch"><input type="checkbox" checked={h.active} onChange={e => setH({ ...h, active: e.target.checked })} /><span>العادة مفعّلة</span></label>}
        {err && <p className="msg-err" role="alert">{err}</p>}
        <button className="btn primary block" disabled={!valid || busy}>حفظ</button>
        {onDelete && <button type="button" className="btn danger block" disabled={busy} onClick={() => { if (confirm('حذف العادة وكل سجلها؟')) void run(onDelete) }}>حذف العادة</button>}
      </form>
    </Sheet>
  )
}
