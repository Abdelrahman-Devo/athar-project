import type { ComponentType } from 'react'
import { useQuery, useStore } from './data/DataContext'
import { Link, usePath } from './core/router'
import { Icon, Logo, Splash } from './ui/kit'
import Onboarding from './features/Onboarding'
import Today from './features/Today'
import Habits from './features/Habits'
import Goals from './features/Goals'
import Journal from './features/Journal'
import Account from './features/Account'

const TABS = [
  { path: '/today', label: 'اليوم', icon: 'today' },
  { path: '/habits', label: 'العادات', icon: 'habits' },
  { path: '/goals', label: 'رحلتي', icon: 'goals' },
  { path: '/journal', label: 'السجل', icon: 'journal' },
  { path: '/account', label: 'حسابي', icon: 'account' }
]
const SCREENS: Record<string, ComponentType> = { '/today': Today, '/habits': Habits, '/goals': Goals, '/journal': Journal, '/account': Account }

export default function App() {
  const store = useStore()
  const profile = useQuery(s => s.getProfile())
  const path = usePath()

  if (profile.loading) return <Splash />
  if (profile.error || !profile.data) return <div className="center-screen"><p className="msg-err" role="alert">{profile.error ?? 'تعذر تحميل حسابك'}</p></div>
  if (!profile.data.onboarded) return <Onboarding name={profile.data.displayName} />

  const Screen = SCREENS[path] ?? Today
  const nav = (cls: string) => TABS.map(t => (
    <Link key={t.path} to={t.path} className={`${cls} ${path === t.path ? 'on' : ''}`} aria-current={path === t.path ? 'page' : undefined}><Icon name={t.icon} /><span>{t.label}</span></Link>
  ))
  return (
    <div className="shell">
      <aside className="rail"><Logo size={72} />{nav('rail-link')}</aside>
      <div className="col">
        <div className="topbar"><Logo size={30} /><b>أثر</b>{store.mode === 'local' && <span className="tag mute">وضع محلي</span>}</div>
        <main className="page"><Screen /></main>
      </div>
      <nav className="tabbar" aria-label="التنقل">{nav('tab')}</nav>
    </div>
  )
}
