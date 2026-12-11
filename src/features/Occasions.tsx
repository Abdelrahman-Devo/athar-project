import { addDays, prettyDate, todayISO } from '../core/dates'
import { hijriOf, upcoming } from '../core/hijri'

export default function Occasions() {
  const today = todayISO(), list = upcoming(today, 45), h = hijriOf(today)
  return (
    <>
      <p className="sub">تقويم أم القرى الحسابي. التواريخ تقريبية وقد تختلف يومًا بحسب رؤية الهلال في بلدك.</p>
      {h && <p className="panel">اليوم {h.day}/{h.month}/{h.year} هـ</p>}
      <h2 className="sec">خلال 45 يومًا</h2>
      {list.length === 0 ? <p className="muted">لا مناسبات في هذه الفترة.</p> : (
        <ul className="cards">{list.map(({ date, occ }) => (
          <li key={date + occ.key} className="row"><div className="grow"><b>{occ.title}</b><small>{prettyDate(date)}{date === today ? ' · اليوم' : date === addDays(today, 1) ? ' · غدًا' : ''} — {occ.note}</small></div></li>
        ))}</ul>
      )}
    </>
  )
}
