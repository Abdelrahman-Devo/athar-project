import { useEffect, useState, type FormEvent } from 'react'
import { supabase, type Profile } from '../../lib/supabase'

type Content = { id: string; title: string; kind: string; source: string; status: string; url: string | null }
type Stats = { users: number; active_users_30d: number; published_content: number; published_seasons: number }

export default function Admin() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [users, setUsers] = useState<Profile[]>([])
  const [content, setContent] = useState<Content[]>([])
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')

  const load = async () => {
    const [s, u, c] = await Promise.all([
      supabase.rpc('admin_stats'),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('content').select('id,title,kind,source,status,url').order('created_at', { ascending: false })
    ])
    if (s.error || u.error || c.error) { setErr('تعذر التحميل أو لا تملك الصلاحية'); return }
    setStats(s.data as Stats); setUsers(u.data as Profile[]); setContent(c.data as Content[])
  }
  useEffect(() => { load() }, [])

  const setUser = async (id: string, p: Partial<Profile>) => {
    const { error } = await supabase.from('profiles').update(p).eq('id', id)
    if (error) setErr(error.message); else load()
  }
  async function addContent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const status = String(f.get('status'))
    const { error } = await supabase.from('content').insert({
      title: String(f.get('title')), kind: String(f.get('kind')), source: String(f.get('source')),
      url: String(f.get('url')) || null, description: String(f.get('description')) || null, status,
      published_at: status === 'published' ? new Date().toISOString() : null
    })
    if (error) setErr(error.message); else { e.currentTarget.reset(); load() }
  }
  const setStatus = async (id: string, status: string) => {
    await supabase.from('content').update({ status, published_at: status === 'published' ? new Date().toISOString() : null }).eq('id', id); load()
  }
  const del = async (id: string) => { if (confirm('حذف المحتوى؟')) { await supabase.from('content').delete().eq('id', id); load() } }

  const shown = users.filter(u => (u.display_name ?? '').includes(q))
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-bold">لوحة الإدارة</h1>
      {err && <p className="text-red-600" role="alert">{err}</p>}
      {stats && (
        <div className="grid grid-cols-2 gap-2">
          {([['المستخدمون', stats.users], ['نشطون (30 يومًا)', stats.active_users_30d], ['محتوى منشور', stats.published_content], ['مواسم منشورة', stats.published_seasons]] as const)
            .map(([l, v]) => <div key={l} className="card"><div className="muted text-sm">{l}</div><div className="text-2xl font-bold">{v}</div></div>)}
        </div>
      )}

      <section className="grid gap-2">
        <h2 className="font-bold">المستخدمون</h2>
        <input className="input" placeholder="بحث بالاسم" value={q} onChange={e => setQ(e.target.value)} />
        {shown.map(u => (
          <div key={u.id} className="card flex justify-between items-center text-sm">
            <div><b>{u.display_name}</b> <span className="muted">{u.role === 'admin' ? '· مدير' : ''}{u.is_disabled ? ' · معطّل' : ''}</span></div>
            <div className="flex gap-2">
              <button className="btn-ghost !py-1 !px-3" onClick={() => setUser(u.id, { is_disabled: !u.is_disabled })}>{u.is_disabled ? 'تفعيل' : 'تعطيل'}</button>
              <button className="btn-ghost !py-1 !px-3" onClick={() => setUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' })}>{u.role === 'admin' ? 'سحب الإدارة' : 'ترقية'}</button>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-2">
        <h2 className="font-bold">المحتوى</h2>
        <form onSubmit={addContent} className="card grid gap-2">
          <input className="input" name="title" required placeholder="العنوان" />
          <textarea className="input" name="description" placeholder="الوصف" rows={2} />
          <input className="input" name="source" required placeholder="المصدر (إلزامي)" />
          <input className="input" name="url" type="url" placeholder="الرابط (اختياري)" dir="ltr" />
          <div className="grid grid-cols-2 gap-2">
            <select className="input" name="kind"><option value="article">مقال</option><option value="lesson">درس</option><option value="video">فيديو</option><option value="benefit">فائدة</option><option value="reading_plan">خطة قراءة</option><option value="playlist">قائمة تشغيل</option></select>
            <select className="input" name="status"><option value="draft">مسودة</option><option value="in_review">قيد المراجعة</option><option value="published">منشور</option></select>
          </div>
          <button className="btn">إضافة</button>
        </form>
        {content.map(c => (
          <div key={c.id} className="card text-sm flex justify-between items-center gap-2">
            <div><b>{c.title}</b><div className="muted">{c.source} · {c.status}</div></div>
            <div className="flex gap-2">
              {c.status !== 'published' && <button className="btn-ghost !py-1 !px-3" onClick={() => setStatus(c.id, 'published')}>نشر</button>}
              {c.status === 'published' && <button className="btn-ghost !py-1 !px-3" onClick={() => setStatus(c.id, 'draft')}>إخفاء</button>}
              <button className="btn-ghost !py-1 !px-3" onClick={() => del(c.id)}>حذف</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
