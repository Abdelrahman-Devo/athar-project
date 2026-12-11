import { useData, useQuery } from '../data/DataContext'
import { KHATMA_PAGES } from '../data/types'
import { todayISO } from '../core/dates'
import { Chips } from '../ui/kit'

export default function Khatma() {
  const { store, bump } = useData()
  const profile = useQuery(s => s.getProfile())
  const prefs = profile.data?.prefs
  if (!prefs) return <p className="muted">…</p>
  const k = prefs.khatma
  const save = (n: Partial<typeof k>) => void store.updateProfile({ prefs: { ...prefs, khatma: { ...k, ...n } } }).then(bump)
  function add(n: number) {
    let pages = Math.max(0, k.pages + n), times = k.times
    while (pages >= KHATMA_PAGES) { pages -= KHATMA_PAGES; times++ }
    save({ pages, times, startedOn: k.startedOn ?? todayISO() })
  }
  const daily = Math.ceil(KHATMA_PAGES / k.days)
  return (
    <>
      <p className="sub">تتبّع قراءتك أو سماعك بصفحات المصحف (604 صفحة في طبعة المدينة).</p>
      <section className="panel stack">
        <p><span className="big-num">{k.pages}</span> <span className="muted">من {KHATMA_PAGES} صفحة</span></p>
        <div className="bar" aria-hidden="true"><i style={{ width: `${Math.round(k.pages / KHATMA_PAGES * 100)}%` }} /></div>
        {k.times > 0 && <p className="msg-ok" role="status">ما شاء الله، أتممت {k.times} ختمة. تقبّل الله منك.</p>}
        <div className="pillrow">{[1, 5, 10, 20].map(n => <button key={n} className="chip" onClick={() => add(n)}>+{n}</button>)}<button className="chip" onClick={() => add(-1)} disabled={!k.pages && !k.times}>−1</button></div>
      </section>
      <h2 className="sec">وردك اليومي</h2>
      <div className="stack">
        <Chips<number> label="مدة الختمة" value={k.days} onChange={v => save({ days: v })} options={[{ value: 30, label: '30 يومًا' }, { value: 60, label: '60 يومًا' }, { value: 90, label: '90 يومًا' }, { value: 180, label: '6 أشهر' }]} />
        <p className="muted">لتختم في {k.days} يومًا: نحو <b>{daily}</b> {daily === 1 ? 'صفحة' : 'صفحات'} يوميًا.</p>
        {k.startedOn && <button className="btn ghost" onClick={() => { if (confirm('بدء ختمة جديدة من الصفحة الأولى؟ عدد الختمات المكتملة يبقى.')) save({ pages: 0, startedOn: todayISO() }) }}>ابدأ ختمة جديدة</button>}
      </div>
    </>
  )
}
