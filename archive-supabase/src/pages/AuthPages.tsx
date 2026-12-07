import { asset } from '../lib/assets'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen grid place-items-center p-5">
      <div className="w-full max-w-sm">
        <Link to="/"><img src={asset('logo.svg')} alt="أثر" className="w-24 mx-auto mb-4 dark:hidden" /><img src={asset('logo-dark.svg')} alt="أثر" className="w-24 mx-auto mb-4 hidden dark:block" /></Link>
        <h1 className="text-xl font-bold text-center mb-4">{title}</h1>
        <div className="card">{children}</div>
      </div>
    </div>
  )
}
const Msg = ({ m }: { m: { t: 'err' | 'ok'; s: string } | null }) =>
  m ? <p className={`text-sm ${m.t === 'err' ? 'text-red-600' : 'text-sage'}`} role="alert">{m.s}</p> : null

function useForm(action: (f: FormData) => Promise<string | void>) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ t: 'err' | 'ok'; s: string } | null>(null)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setMsg(null)
    try { const ok = await action(new FormData(e.currentTarget)); if (ok) setMsg({ t: 'ok', s: ok }) }
    catch (err) { setMsg({ t: 'err', s: err instanceof Error ? err.message : 'حدث خطأ' }) }
    setBusy(false)
  }
  return { busy, msg, submit }
}

export function Login() {
  const nav = useNavigate(); const { session } = useAuth()
  const { busy, msg, submit } = useForm(async f => {
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    if (error) throw new Error('البريد أو كلمة المرور غير صحيحة')
    nav('/app')
  })
  if (session) return <Navigate to="/app" replace />
  return (
    <Shell title="تسجيل الدخول">
      <form onSubmit={submit} className="grid gap-3">
        <input className="input" name="email" type="email" required placeholder="البريد الإلكتروني" dir="ltr" autoComplete="email" />
        <input className="input" name="password" type="password" required placeholder="كلمة المرور" dir="ltr" autoComplete="current-password" />
        <Msg m={msg} />
        <button className="btn" disabled={busy}>{busy ? '...' : 'دخول'}</button>
        <Link to="/forgot" className="text-sm muted text-center">نسيت كلمة المرور؟</Link>
        <Link to="/register" className="text-sm text-center">ليس لديك حساب؟ أنشئ حسابًا</Link>
      </form>
    </Shell>
  )
}

export function Register() {
  const nav = useNavigate()
  const { busy, msg, submit } = useForm(async f => {
    const password = String(f.get('password'))
    if (password.length < 8) throw new Error('كلمة المرور يجب ألا تقل عن 8 أحرف')
    const { data, error } = await supabase.auth.signUp({
      email: String(f.get('email')), password,
      options: { data: { display_name: String(f.get('name')) }, emailRedirectTo: window.location.origin + import.meta.env.BASE_URL + 'login' }
    })
    if (error) throw new Error(error.message)
    if (data.session) { nav('/app'); return }
    return 'تم إنشاء الحساب. افتح بريدك واضغط رابط التأكيد ثم سجّل الدخول.'
  })
  return (
    <Shell title="إنشاء حساب">
      <form onSubmit={submit} className="grid gap-3">
        <input className="input" name="name" required placeholder="الاسم" autoComplete="name" />
        <input className="input" name="email" type="email" required placeholder="البريد الإلكتروني" dir="ltr" autoComplete="email" />
        <input className="input" name="password" type="password" required minLength={8} placeholder="كلمة المرور (8 أحرف على الأقل)" dir="ltr" autoComplete="new-password" />
        <Msg m={msg} />
        <button className="btn" disabled={busy}>{busy ? '...' : 'إنشاء الحساب'}</button>
        <Link to="/login" className="text-sm text-center">لديك حساب؟ سجّل الدخول</Link>
      </form>
    </Shell>
  )
}

export function Forgot() {
  const { busy, msg, submit } = useForm(async f => {
    const { error } = await supabase.auth.resetPasswordForEmail(String(f.get('email')), { redirectTo: window.location.origin + import.meta.env.BASE_URL + 'reset-password' })
    if (error) throw new Error(error.message)
    return 'إذا كان البريد مسجلًا، سيصلك رابط الاستعادة.'
  })
  return (
    <Shell title="استعادة كلمة المرور">
      <form onSubmit={submit} className="grid gap-3">
        <input className="input" name="email" type="email" required placeholder="البريد الإلكتروني" dir="ltr" />
        <Msg m={msg} />
        <button className="btn" disabled={busy}>{busy ? '...' : 'إرسال الرابط'}</button>
        <Link to="/login" className="text-sm muted text-center">رجوع</Link>
      </form>
    </Shell>
  )
}

export function ResetPassword() {
  const nav = useNavigate()
  const { busy, msg, submit } = useForm(async f => {
    const password = String(f.get('password'))
    if (password.length < 8) throw new Error('كلمة المرور يجب ألا تقل عن 8 أحرف')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw new Error(error.message)
    nav('/app')
  })
  return (
    <Shell title="كلمة مرور جديدة">
      <form onSubmit={submit} className="grid gap-3">
        <input className="input" name="password" type="password" required minLength={8} placeholder="كلمة المرور الجديدة" dir="ltr" autoComplete="new-password" />
        <Msg m={msg} />
        <button className="btn" disabled={busy}>{busy ? '...' : 'حفظ'}</button>
      </form>
    </Shell>
  )
}
