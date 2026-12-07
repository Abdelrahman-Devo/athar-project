import { asset } from '../lib/assets'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'

const items = [
  { to: '/app', label: 'اليوم', end: true },
  { to: '/app/journey', label: 'رحلتي' },
  { to: '/app/habits', label: 'العادات' },
  { to: '/app/journal', label: 'سجل الأثر' },
  { to: '/app/seasons', label: 'المواسم' },
  { to: '/app/content', label: 'المحتوى' },
  { to: '/app/settings', label: 'حسابي' }
]

export default function Layout({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const all = profile?.role === 'admin' ? [...items, { to: '/admin', label: 'الإدارة' }] : items
  const link = ({ isActive }: { isActive: boolean }) =>
    `px-2 py-2 rounded-xl text-xs md:text-sm md:px-3 font-semibold ${isActive ? 'bg-sage-100 text-forest dark:bg-forest-700' : 'muted'}`
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden md:flex md:w-56 flex-col gap-1 p-4 border-l" style={{ borderColor: 'var(--line)' }}>
        <img src={asset('logo.svg')} alt="أثر" className="w-20 mx-auto mb-4 dark:hidden" />
        <img src={asset('logo-dark.svg')} alt="أثر" className="w-20 mx-auto mb-4 hidden dark:block" />
        {all.map(i => <NavLink key={i.to} to={i.to} end={i.end} className={link}>{i.label}</NavLink>)}
      </aside>
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 pb-28 md:pb-8">{children}</main>
      <nav className="md:hidden fixed bottom-0 inset-x-0 border-t flex justify-around py-2"
           style={{ background: 'var(--card)', borderColor: 'var(--line)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 8px)' }}>
        {all.map(i => <NavLink key={i.to} to={i.to} end={i.end} className={link}>{i.label}</NavLink>)}
      </nav>
    </div>
  )
}
