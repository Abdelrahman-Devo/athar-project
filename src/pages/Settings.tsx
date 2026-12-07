import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function Settings() {
  const { profile, session } = useAuth()
  const nav = useNavigate()
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') ?? 'light')

  function applyTheme(t: 'light' | 'dark') {
    setTheme(t); document.documentElement.setAttribute('data-theme', t)
    try { localStorage.setItem('athar-theme', t) } catch { /* ignore */ }
  }
  async function logout() { await supabase.auth.signOut(); nav('/') }

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">حسابي</h1>
      <div className="card"><div>{profile?.display_name}</div><div className="muted text-sm" dir="ltr">{session?.user.email}</div></div>
      <div className="card flex gap-2">
        <button className={theme === 'light' ? 'btn' : 'btn-ghost'} onClick={() => applyTheme('light')}>فاتح</button>
        <button className={theme === 'dark' ? 'btn' : 'btn-ghost'} onClick={() => applyTheme('dark')}>داكن</button>
      </div>
      <button className="btn-ghost" onClick={logout}>تسجيل الخروج</button>
    </div>
  )
}
