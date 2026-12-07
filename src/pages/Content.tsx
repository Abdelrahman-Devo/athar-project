import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type Item = { id: string; title: string; description: string | null; kind: string; source: string; url: string | null; published_at: string | null }

export default function Content() {
  const [items, setItems] = useState<Item[]>([])
  const [favs, setFavs] = useState<Set<string>>(new Set())
  const [onlyFavs, setOnlyFavs] = useState(false)
  const [err, setErr] = useState('')

  const load = async () => {
    const [c, f] = await Promise.all([
      supabase.from('content').select('id,title,description,kind,source,url,published_at').eq('status', 'published').order('published_at', { ascending: false }),
      supabase.from('user_favorites').select('content_id')
    ])
    if (c.error || f.error) { setErr('تعذر التحميل'); return }
    setItems(c.data as Item[]); setFavs(new Set((f.data ?? []).map(x => x.content_id as string)))
  }
  useEffect(() => { load() }, [])

  async function toggle(id: string) {
    const { data: u } = await supabase.auth.getUser()
    if (favs.has(id)) await supabase.from('user_favorites').delete().eq('content_id', id)
    else await supabase.from('user_favorites').insert({ user_id: u.user!.id, content_id: id })
    load()
  }
  const shown = items.filter(i => !onlyFavs || favs.has(i.id))
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">المحتوى</h1>
      {err && <p className="text-red-600" role="alert">{err}</p>}
      <label className="text-sm"><input type="checkbox" checked={onlyFavs} onChange={e => setOnlyFavs(e.target.checked)} /> المفضلة فقط</label>
      {shown.length === 0 && <p className="muted text-center">لا يوجد محتوى منشور بعد.</p>}
      {shown.map(i => (
        <article key={i.id} className="card grid gap-1">
          <div className="flex justify-between"><b>{i.title}</b>
            <button onClick={() => toggle(i.id)} aria-label="مفضلة" aria-pressed={favs.has(i.id)}>{favs.has(i.id) ? '★' : '☆'}</button></div>
          {i.description && <p className="muted text-sm leading-7">{i.description}</p>}
          <div className="text-xs muted">المصدر: {i.source}{i.published_at ? ` · ${new Date(i.published_at).toLocaleDateString('ar-EG')}` : ''}</div>
          {i.url && <a href={i.url} target="_blank" rel="noopener noreferrer" className="underline text-sm">فتح الرابط</a>}
        </article>
      ))}
    </div>
  )
}
