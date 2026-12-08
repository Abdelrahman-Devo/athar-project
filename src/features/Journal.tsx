import { useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import { prettyDate } from '../core/dates'
import { Chips, Empty, Icon, Sheet } from '../ui/kit'
import { JOURNAL_KINDS, type JournalKind } from '../data/types'

const kinds = (Object.keys(JOURNAL_KINDS) as JournalKind[]).map(k => ({ value: k, label: JOURNAL_KINDS[k] }))

export default function Journal() {
  const { store, bump } = useData()
  const [kind, setKind] = useState<JournalKind | ''>('')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const items = useQuery(s => s.listJournal({ kind: kind || undefined, query: q }), [kind, q])

  return (
    <>
      <header className="page-head"><h1>سجل الأثر</h1>
        <button className="btn primary" onClick={() => setAdding(true)}><Icon name="plus" size={18} /> تدوينة</button></header>
      <p className="sub">خاص بك وحدك. لا يراه أحد.</p>
      <div className="search"><Icon name="search" size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث في سجلك" aria-label="بحث" /></div>
      <Chips label="النوع" value={kind} onChange={v => setKind(kind === v ? '' : v)} options={kinds} />
      {items.error && <p className="msg-err" role="alert">{items.error}</p>}
      {!items.loading && !items.data?.length ? <Empty title={q || kind ? 'لا نتائج' : 'لا توجد تدوينات بعد'}>{q || kind ? '' : 'دوّن إنجازًا أو تأملًا أو درسًا استفدت منه.'}</Empty> : (
        <ul className="cards">
          {items.data?.map(j => (
            <li key={j.id} className="entry">
              <div className="row-between"><span className="tag">{JOURNAL_KINDS[j.kind]}</span><small>{prettyDate(j.date)}</small></div>
              <p>{j.body}</p>
              <button className="link danger-text" onClick={() => { if (confirm('حذف هذه التدوينة؟')) void store.deleteJournal(j.id).then(bump) }}>حذف</button>
            </li>
          ))}
        </ul>
      )}
      {adding && <AddSheet onClose={() => setAdding(false)} onSave={async (k, b) => { await store.addJournal(k, b); bump(); setAdding(false) }} />}
    </>
  )
}

function AddSheet({ onClose, onSave }: { onClose: () => void; onSave: (k: JournalKind, b: string) => Promise<void> }) {
  const [k, setK] = useState<JournalKind>('achievement')
  const [b, setB] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <Sheet title="تدوينة جديدة" onClose={onClose}>
      <form className="stack" onSubmit={e => { e.preventDefault(); if (!b.trim()) return; setBusy(true); onSave(k, b.trim()).catch((x: unknown) => { setErr(x instanceof Error ? x.message : 'تعذر الحفظ'); setBusy(false) }) }}>
        <Chips label="النوع" value={k} onChange={setK} options={kinds} />
        <textarea rows={6} value={b} onChange={e => setB(e.target.value)} placeholder="اكتب هنا" required aria-label="النص" />
        {err && <p className="msg-err" role="alert">{err}</p>}
        <button className="btn primary block" disabled={busy || !b.trim()}>حفظ</button>
      </form>
    </Sheet>
  )
}
