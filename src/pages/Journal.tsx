import { useEffect, useState, type FormEvent } from 'react'
import { supabase, type Reflection } from '../lib/supabase'

const KINDS: Record<string, string> = { achievement: 'إنجاز', reflection: 'تأمل', lesson: 'درس', moment: 'موقف', change: 'تغيير لاحظته' }

export default function Journal() {
  const [items, setItems] = useState<Reflection[]>([])
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [from, setFrom] = useState('')
  const [err, setErr] = useState('')

  const load = async () => {
    let query = supabase.from('reflections').select('*').order('entry_date', { ascending: false }).order('created_at', { ascending: false })
    if (kind) query = query.eq('kind', kind)
    if (from) query = query.gte('entry_date', from)
    if (q.trim()) query = query.ilike('body', `%${q.trim().replace(/[%_]/g, '')}%`)
    const { data, error } = await query
    if (error) setErr('تعذر التحميل'); else setItems(data as Reflection[])
  }
  useEffect(() => { load() }, [kind, from, q])

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const { data: u } = await supabase.auth.getUser()
    const { error } = await supabase.from('reflections').insert({ user_id: u.user!.id, kind: String(f.get('kind')), body: String(f.get('body')).trim() })
    if (error) setErr('تعذر الحفظ'); else { e.currentTarget.reset(); load() }
  }
  const remove = async (id: string) => { if (confirm('حذف هذا السجل؟')) { await supabase.from('reflections').delete().eq('id', id); load() } }

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">سجل الأثر</h1>
      <p className="muted text-sm">خاص بك وحدك، لا يراه أحد.</p>
      {err && <p className="text-red-600" role="alert">{err}</p>}
      <form onSubmit={add} className="card grid gap-2">
        <select className="input" name="kind">{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <textarea className="input" name="body" required rows={3} placeholder="اكتب هنا..." />
        <button className="btn">حفظ</button>
      </form>
      <div className="grid grid-cols-3 gap-2">
        <input className="input col-span-3 md:col-span-1" placeholder="بحث" value={q} onChange={e => setQ(e.target.value)} />
        <select className="input" value={kind} onChange={e => setKind(e.target.value)}><option value="">كل الأنواع</option>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="من تاريخ" />
      </div>
      {items.length === 0 && <p className="muted text-center">لا توجد سجلات.</p>}
      {items.map(r => (
        <article key={r.id} className="card">
          <div className="flex justify-between text-sm muted"><span>{KINDS[r.kind]} · {r.entry_date}</span>
            <button onClick={() => remove(r.id)} className="underline">حذف</button></div>
          <p className="mt-2 whitespace-pre-wrap leading-8">{r.body}</p>
        </article>
      ))}
    </div>
  )
}
