import { useData, useQuery } from '../data/DataContext'
import { PRAYERS, type PrayerKey } from '../core/prayer'
import { Icon } from '../ui/kit'

export default function Qada() {
  const { store, bump } = useData()
  const profile = useQuery(s => s.getProfile())
  const prefs = profile.data?.prefs
  if (!prefs) return <p className="muted">…</p>
  const total = PRAYERS.reduce((a, p) => a + prefs.qada[p.key], 0)
  const set = (k: PrayerKey, n: number) => void store.updateProfile({ prefs: { ...prefs, qada: { ...prefs.qada, [k]: Math.max(0, Math.min(99999, n)) } } }).then(bump)
  return (
    <>
      <p className="sub">عدّاد خاص بك لما تريد قضاءه من الصلوات. لا حكم هنا ولا مقارنة، فقط رقم يساعدك أن تمضي.</p>
      <p className="panel"><span className="big-num">{total}</span> <span className="muted">صلاة متبقية</span></p>
      <ul className="cards">
        {PRAYERS.map(p => (
          <li key={p.key} className="row">
            <div className="grow"><b>{p.label}</b></div>
            <div className="counter">
              <button className="icon-btn" aria-label={`قضيت ${p.label}`} disabled={!prefs.qada[p.key]} onClick={() => set(p.key, prefs.qada[p.key] - 1)}><Icon name="minus" /></button>
              <b>{prefs.qada[p.key]}</b>
              <button className="icon-btn" aria-label={`أضف ${p.label}`} onClick={() => set(p.key, prefs.qada[p.key] + 1)}><Icon name="plus" /></button>
            </div>
          </li>
        ))}
      </ul>
      <p className="muted small gap">اضغط «−» كلما قضيت صلاة. وللإضافة بالعدد الكبير حدّده بنفسك بعد مراجعة أهل العلم في حالتك.</p>
      <label className="field gap"><span>ضبط سريع: أضف عددًا لكل صلاة</span>
        <input type="number" min={0} max={9999} inputMode="numeric" placeholder="مثلًا 30" onKeyDown={e => {
          if (e.key !== 'Enter') return
          const n = Number((e.target as HTMLInputElement).value) || 0
          if (n > 0) void store.updateProfile({ prefs: { ...prefs, qada: Object.fromEntries(PRAYERS.map(p => [p.key, prefs.qada[p.key] + n])) as typeof prefs.qada } }).then(bump)
          ;(e.target as HTMLInputElement).value = ''
        }} /><small>اكتب الرقم ثم Enter.</small></label>
    </>
  )
}
