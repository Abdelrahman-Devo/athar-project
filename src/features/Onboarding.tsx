import { useState } from 'react'
import { useData } from '../data/DataContext'
import { Chips, Logo } from '../ui/kit'
import { PlacePicker, setPlace, usePlace } from './Prayers'
import { LIFE_IDEAS } from './Habits'
import { navigate } from '../core/router'

export const FOCUS = [
  { id: 'prayer', label: 'المحافظة على الصلاة', habits: ['صلاة الفجر في وقتها', 'ركعتا الضحى'] },
  { id: 'quran', label: 'قراءة القرآن', habits: ['ورد القرآن اليومي'] },
  { id: 'hifz', label: 'حفظ القرآن', habits: ['مراجعة المحفوظ'] },
  { id: 'adhkar', label: 'أذكار الصباح والمساء', habits: ['أذكار الصباح', 'أذكار المساء'] },
  { id: 'knowledge', label: 'طلب العلم الشرعي', habits: ['قراءة أو سماع درس علم'] },
  { id: 'character', label: 'تحسين الأخلاق', habits: ['خُلق أعمل عليه اليوم'] },
  { id: 'tawba', label: 'التوبة وترك العادات السيئة', habits: ['الاستغفار'] },
  { id: 'new', label: 'بناء عادات إيمانية جديدة', habits: ['عادة صغيرة جديدة'] }
]

export default function Onboarding({ name }: { name: string }) {
  const { store, bump } = useData()
  const [step, setStep] = useState(0)
  const [who, setWho] = useState(name)
  const [focus, setFocus] = useState<string[]>([])
  const [picked, setPicked] = useState<string[]>([])
  const place = usePlace()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v])
  const options = FOCUS.filter(f => focus.includes(f.id)).flatMap(f => f.habits.map(h => ({ value: `${f.id}::${h}`, label: h })))
  const lifeOptions = LIFE_IDEAS.map(h => ({ value: `life::${h}`, label: h }))

  async function finish() {
    setBusy(true); setErr('')
    try {
      const goalIds = new Map<string, string>()
      for (const id of focus) {
        const f = FOCUS.find(x => x.id === id)!
        goalIds.set(id, (await store.saveGoal({ title: f.label, note: '', status: 'active' })).id)
      }
      for (const key of picked) {
        const [fid, title] = key.split('::')
        await store.saveHabit({ title, category: fid === 'life' ? 'life' : 'faith', days: [0, 1, 2, 3, 4, 5, 6], timesPerDay: 1, unit: '', step: 1, anchor: null, active: true, goalId: goalIds.get(fid) ?? null })
      }
      await store.updateProfile({ displayName: who.trim(), focus, onboarded: true })
      bump(); navigate('/today')
    } catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ'); setBusy(false) }
  }

  return (
    <main className="onb">
      <div className="steps" aria-label={`الخطوة ${step + 1} من 4`}>{[0, 1, 2, 3].map(i => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      {step === 0 && (
        <section className="stack">
          <Logo size={110} />
          <h1>كل خطوة تترك أثرًا</h1>
          <p className="sub">رحلتك نحو حياة أقرب إلى الله تبدأ بخطوة صغيرة. سنجهّز معك البداية في دقيقة.</p>
          <label className="field"><span>بماذا نناديك؟ (اختياري)</span><input value={who} onChange={e => setWho(e.target.value)} maxLength={40} /></label>
          <button className="btn primary block" onClick={() => setStep(1)}>ابدأ</button>
        </section>
      )}
      {step === 1 && (
        <section className="stack">
          <h1>ما الذي تريد أن تبدأ به؟</h1>
          <p className="sub">اختر ما يهمك الآن. تستطيع التغيير في أي وقت.</p>
          <Chips multi label="الأهداف" options={FOCUS.map(f => ({ value: f.id, label: f.label }))} value={focus} onChange={v => { setFocus(toggle(focus, v)); setPicked([]) }} />
          <div className="row-btns">
            <button className="btn ghost" onClick={() => setStep(0)}>رجوع</button>
            <button className="btn primary grow" disabled={!focus.length} onClick={() => setStep(2)}>التالي</button>
          </div>
        </section>
      )}
      {step === 2 && (
        <section className="stack">
          <h1>مواقيت الصلاة</h1>
          <p className="sub">الصلوات الخمس أساس يومك في أثر. حدّد موقعك لنعرض لك مواقيتها.</p>
          <PlacePicker value={place} onChange={setPlace} />
          <div className="row-btns">
            <button className="btn ghost" onClick={() => setStep(1)}>رجوع</button>
            <button className="btn primary grow" onClick={() => setStep(3)}>{place ? 'التالي' : 'لاحقًا'}</button>
          </div>
        </section>
      )}
      {step === 3 && (
        <section className="stack">
          <h1>اختر عادة صغيرة تبدأ بها</h1>
          <p className="sub">ابدأ بواحدة أو اثنتين فقط. الاستمرار أهم من الكثرة.</p>
          <h2>عادات إيمانية</h2>
          <Chips multi label="العادات المقترحة" options={options} value={picked} onChange={v => setPicked(toggle(picked, v))} />
          <h2>عادات الحياة</h2>
          <Chips multi label="عادات الحياة" options={lifeOptions} value={picked} onChange={v => setPicked(toggle(picked, v))} />
          {err && <p className="msg-err" role="alert">{err}</p>}
          <div className="row-btns">
            <button className="btn ghost" onClick={() => setStep(2)}>رجوع</button>
            <button className="btn primary grow" disabled={busy} onClick={finish}>{picked.length ? 'ابدأ رحلتي' : 'تخطّي وابدأ'}</button>
          </div>
        </section>
      )}
    </main>
  )
}
