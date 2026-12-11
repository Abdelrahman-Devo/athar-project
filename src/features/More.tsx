import type { ComponentType } from 'react'
import { Link, usePath } from '../core/router'
import { useQuery, useStore } from '../data/DataContext'
import { Icon } from '../ui/kit'
import Qibla from './Qibla'
import Qada from './Qada'
import Khatma from './Khatma'
import Month from './Month'
import Occasions from './Occasions'
import Reminders from './Reminders'
import Seasons from './Seasons'
import Admin from './Admin'
import Account from './Account'

interface Item { path: string; title: string; hint: string; Comp: ComponentType; admin?: boolean }
const ITEMS: Item[] = [
  { path: 'qibla', title: 'القبلة', hint: 'اتجاه الكعبة من موقعك', Comp: Qibla },
  { path: 'khatma', title: 'ختمة القرآن', hint: 'تتبّع صفحاتك ووردك اليومي', Comp: Khatma },
  { path: 'qada', title: 'قضاء الصلوات', hint: 'عدّاد خاص بك', Comp: Qada },
  { path: 'month', title: 'ملخص الشهر', hint: 'آخر 30 يومًا', Comp: Month },
  { path: 'occasions', title: 'المناسبات الهجرية', hint: 'الأيام البيض وعرفة وعاشوراء…', Comp: Occasions },
  { path: 'seasons', title: 'المواسم', hint: 'رمضان وغيره بخطط جاهزة', Comp: Seasons },
  { path: 'reminders', title: 'التذكيرات', hint: 'تنبيهات الصلاة والمراجعة', Comp: Reminders },
  { path: 'settings', title: 'حسابي وبياناتي', hint: 'الاسم والمظهر والنسخ الاحتياطي', Comp: Account },
  { path: 'admin', title: 'لوحة الإدارة', hint: 'إدارة المواسم', Comp: Admin, admin: true }
]

export default function More() {
  const path = usePath()
  const store = useStore()
  const profile = useQuery(s => s.getProfile())
  const sub = path.startsWith('/more/') ? path.slice(6) : path === '/account' ? 'settings' : ''
  const cur = ITEMS.find(i => i.path === sub)
  if (cur) return (
    <>
      <Link to="/more" className="crumb"><Icon name="back" size={16} /> المزيد</Link>
      <header className="page-head"><h1>{cur.title}</h1></header>
      <cur.Comp />
    </>
  )
  const show = ITEMS.filter(i => !i.admin || (store.mode === 'cloud' && profile.data?.role === 'admin'))
  return (
    <>
      <header className="page-head"><h1>المزيد</h1></header>
      <ul className="cards hub">{show.map(i => (
        <li key={i.path}><Link to={`/more/${i.path}`} className="row tap"><div className="grow"><b>{i.title}</b><small>{i.hint}</small></div><Icon name="back" size={16} /></Link></li>
      ))}</ul>
    </>
  )
}
