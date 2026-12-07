import { asset } from './lib/assets'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { isConfigured } from './lib/supabase'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import { Login, Register, Forgot, ResetPassword } from './pages/AuthPages'
import Today from './pages/Today'
import Journey from './pages/Journey'
import Habits from './pages/Habits'
import Journal from './pages/Journal'
import Settings from './pages/Settings'
import Content from './pages/Content'
import Seasons from './pages/Seasons'
import Admin from './pages/admin/Admin'

function Splash() {
  return <div className="min-h-screen grid place-items-center"><img src={asset('logo.svg')} alt="" className="w-24 opacity-70" /></div>
}

function Private() {
  const { session, profile, loading } = useAuth()
  if (loading) return <Splash />
  if (!session) return <Navigate to="/login" replace />
  if (profile?.is_disabled) return <div className="p-8 text-center">تم تعطيل هذا الحساب. تواصل مع الإدارة.</div>
  return <Layout><Outlet /></Layout>
}

// UI guard only. The real protection is RLS + is_admin() on the database side.
function AdminOnly() {
  const { profile, loading } = useAuth()
  if (loading) return <Splash />
  return profile?.role === 'admin' ? <Outlet /> : <Navigate to="/app" replace />
}

export default function App() {
  if (!isConfigured) {
    return (
      <div className="min-h-screen grid place-items-center p-6 text-center" dir="rtl">
        <div className="card max-w-md">
          <h1 className="text-xl font-bold mb-2">إعداد Supabase مطلوب</h1>
          <p className="muted">أنشئ ملف <code dir="ltr">.env</code> من <code dir="ltr">.env.example</code> وضع فيه <code dir="ltr">VITE_SUPABASE_URL</code> و <code dir="ltr">VITE_SUPABASE_ANON_KEY</code> ثم أعد تشغيل الخادم.</p>
        </div>
      </div>
    )
  }
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot" element={<Forgot />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<Private />}>
        <Route path="/app" element={<Today />} />
        <Route path="/app/journey" element={<Journey />} />
        <Route path="/app/habits" element={<Habits />} />
        <Route path="/app/journal" element={<Journal />} />
        <Route path="/app/seasons" element={<Seasons />} />
        <Route path="/app/content" element={<Content />} />
        <Route path="/app/settings" element={<Settings />} />
        <Route element={<AdminOnly />}>
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
