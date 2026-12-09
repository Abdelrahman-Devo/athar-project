import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { addDays, type ISODate } from '../core/dates'
import { CITIES, dayMinutes, fmtIn, fmtTime, guessMethod, loadPlace, METHODS, nextPrayer, nowMinutesAt, PRAYERS, savePlace, type AsrSchool, type MethodId, type Place, type PrayerKey } from '../core/prayer'
import type { PrayerLog } from '../data/types'
import { Chips, Icon, Sheet } from '../ui/kit'

// ───────── الموقع: مخزن صغير مشترك بين الشاشات (محفوظ على الجهاز فقط) ─────────
let current: Place | null = loadPlace()
const subs = new Set<() => void>()
export function setPlace(p: Place | null): void { current = p; savePlace(p); subs.forEach(f => f()) }
export function usePlace(): Place | null {
  return useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb) } }, () => current)
}
/** الوقت الحالي، يتحدّث كل نصف دقيقة. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id) }, [])
  return now
}

export function PlacePicker({ value, onChange }: { value: Place | null; onChange: (p: Place) => void }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const base: Place = value ?? { name: '', lat: 0, lng: 0, method: guessMethod(undefined), asr: 'standard' }

  function locate() {
    if (!('geolocation' in navigator)) { setErr('المتصفح لا يدعم تحديد الموقع. اختر مدينتك من القائمة.'); return }
    setBusy(true); setErr('')
    navigator.geolocation.getCurrentPosition(
      pos => { setBusy(false); onChange({ ...base, name: 'موقعي الحالي', lat: pos.coords.latitude, lng: pos.coords.longitude, tz: undefined, method: value?.name === 'موقعي الحالي' ? base.method : guessMethod(undefined) }) },
      e => { setBusy(false); setErr(e.code === 1 ? 'تم رفض إذن الموقع. اختر مدينتك من القائمة.' : 'تعذر تحديد موقعك. اختر مدينتك من القائمة.') },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 }
    )
  }
  return (
    <div className="stack">
      <button type="button" className="btn primary block" onClick={locate} disabled={busy}>{busy ? 'جارٍ تحديد الموقع…' : 'استخدم موقعي الحالي'}</button>
      {err && <p className="msg-err" role="alert">{err}</p>}
      <label className="field"><span>أو اختر مدينتك</span>
        <select value={CITIES.some(c => c.name === value?.name) ? value!.name : ''} onChange={e => { const c = CITIES.find(x => x.name === e.target.value); if (c) onChange(c) }}>
          <option value="" disabled>اختر…</option>{CITIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select></label>
      {value && <>
        <label className="field"><span>طريقة الحساب</span>
          <select value={value.method} onChange={e => onChange({ ...value, method: e.target.value as MethodId })}>
            {(Object.keys(METHODS) as MethodId[]).map(k => <option key={k} value={k}>{METHODS[k].label}</option>)}</select></label>
        <div className="field"><span>العصر</span>
          <Chips<AsrSchool> label="مذهب العصر" value={value.asr} onChange={v => onChange({ ...value, asr: v })} options={[{ value: 'standard', label: 'الجمهور (مثل الظل)' }, { value: 'hanafi', label: 'الحنفي (مثلا الظل)' }]} /></div>
      </>}
      <p className="muted small">موقعك يُحفظ على جهازك فقط، والمواقيت تُحسب عليه دون إرسال أي بيانات. قد تختلف دقائق قليلة عن التقويم الرسمي لبلدك، فطابقها مع جهة الإفتاء أو مسجدك.</p>
    </div>
  )
}

function PlaceSheet({ onClose }: { onClose: () => void }) {
  const place = usePlace()
  return <Sheet title="موقعك ومواقيت الصلاة" onClose={onClose}><div className="stack"><PlacePicker value={place} onChange={setPlace} /><button className="btn ghost block" onClick={onClose}>تم</button></div></Sheet>
}

export function PrayerCard({ date, logs, pending, onToggle }: {
  date: ISODate; logs: PrayerLog[]; pending: Partial<Record<PrayerKey, boolean>>; onToggle: (k: PrayerKey, done: boolean) => void
}) {
  const place = usePlace()
  const now = useNow()
  const [sheet, setSheet] = useState(false)
  const times = useMemo(() => (place ? dayMinutes(date, place) : null), [place, date])
  const tomorrowFajr = useMemo(() => (place ? dayMinutes(addDays(date, 1), place).fajr : 0), [place, date])
  const done = (k: PrayerKey) => pending[k] ?? logs.some(l => l.prayer === k && l.date === date)
  const next = place && times ? nextPrayer(nowMinutesAt(place.tz, now), times, tomorrowFajr) : null
  const nextLabel = next ? PRAYERS.find(p => p.key === next.key)!.label : ''

  return (
    <section className="prayers" aria-label="الصلوات الخمس">
      <div className="prayers-head">
        <h2>الصلوات</h2>
        <button className="chip" onClick={() => setSheet(true)}>{place ? place.name : 'حدّد موقعك'}</button>
      </div>
      {next && times ? <p className="next-line">القادمة <b>{nextLabel}</b> {fmtTime(next.tomorrow ? tomorrowFajr : times[next.key])} · بعد {fmtIn(next.in)}</p>
        : <p className="next-line muted">حدّد موقعك لتظهر مواقيت الصلاة بدقة.</p>}
      <div className="prayer-grid">
        {PRAYERS.map(p => {
          const d = done(p.key)
          return (
            <button key={p.key} className={`prayer ${d ? 'on' : ''} ${next?.key === p.key ? 'next' : ''}`} onClick={() => onToggle(p.key, !d)} aria-pressed={d} aria-label={`${p.label}${times ? ' ' + fmtTime(times[p.key]) : ''}`}>
              <span className="pn">{p.label}</span>
              <span className="pt">{times ? fmtTime(times[p.key]) : '—'}</span>
              <i>{d && <Icon name="check" size={20} />}</i>
            </button>
          )
        })}
      </div>
      {sheet && <PlaceSheet onClose={() => setSheet(false)} />}
    </section>
  )
}
