import { useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Field, Logo } from '../ui/kit'

type Mode = 'login' | 'register' | 'forgot'
const redirect = (): string => window.location.origin + window.location.pathname

export default function AuthScreen({ sb, recovery, onRecovered }: { sb: SupabaseClient; recovery: boolean; onRecovered: () => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function run(fn: () => Promise<string | void>) {
    setBusy(true); setMsg(null)
    try { const t = await fn(); if (t) setMsg({ ok: true, text: t }) }
    catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : 'حدث خطأ' }) }
    setBusy(false)
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email') ?? '').trim(), password = String(f.get('password') ?? '')
    void run(async () => {
      if (recovery) {
        if (password.length < 8) throw new Error('كلمة المرور 8 أحرف على الأقل')
        const { error } = await sb.auth.updateUser({ password }); if (error) throw new Error(error.message)
        onRecovered(); return
      }
      if (mode === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email, password })
        if (error) throw new Error('البريد أو كلمة المرور غير صحيحة')
      } else if (mode === 'register') {
        if (password.length < 8) throw new Error('كلمة المرور 8 أحرف على الأقل')
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: String(f.get('name') ?? '').trim() }, emailRedirectTo: redirect() } })
        if (error) throw new Error(error.message)
        if (!data.session) return 'أرسلنا لك رسالة تأكيد. افتح بريدك واضغط الرابط ثم ارجع هنا.'
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect() })
        if (error) throw new Error(error.message)
        return 'إن كان البريد مسجلًا ستصلك رسالة بالرابط.'
      }
    })
  }

  const title = recovery ? 'كلمة مرور جديدة' : mode === 'login' ? 'أهلًا بعودتك' : mode === 'register' ? 'ابدأ رحلتك' : 'استعادة كلمة المرور'
  return (
    <main className="auth">
      <Logo size={96} />
      <h1>{title}</h1>
      {!recovery && <p className="sub">كل خطوة تترك أثرًا</p>}
      <form onSubmit={submit} className="stack">
        {mode === 'register' && !recovery && <Field label="الاسم"><input name="name" autoComplete="name" maxLength={40} /></Field>}
        {!recovery && <Field label="البريد الإلكتروني"><input name="email" type="email" required dir="ltr" autoComplete="email" /></Field>}
        {mode !== 'forgot' && <Field label={recovery ? 'كلمة المرور الجديدة' : 'كلمة المرور'}><input name="password" type="password" required minLength={8} dir="ltr" autoComplete={mode === 'login' && !recovery ? 'current-password' : 'new-password'} /></Field>}
        {msg && <p className={msg.ok ? 'msg-ok' : 'msg-err'} role="alert">{msg.text}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? '…' : recovery ? 'حفظ' : mode === 'login' ? 'دخول' : mode === 'register' ? 'إنشاء الحساب' : 'إرسال الرابط'}</button>
      </form>
      {!recovery && (
        <div className="auth-links">
          {mode !== 'login' && <button className="link" onClick={() => { setMode('login'); setMsg(null) }}>عندي حساب</button>}
          {mode !== 'register' && <button className="link" onClick={() => { setMode('register'); setMsg(null) }}>حساب جديد</button>}
          {mode === 'login' && <button className="link" onClick={() => { setMode('forgot'); setMsg(null) }}>نسيت كلمة المرور</button>}
        </div>
      )}
    </main>
  )
}
