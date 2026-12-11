import { useEffect, useRef, useState } from 'react'
import { askPermission, dueReminders, loadReminders, notify, notifPermission, saveReminders, type ReminderSettings } from '../core/reminders'
import { loadPlace } from '../core/prayer'
import { Chips } from '../ui/kit'

/** يعمل داخل التطبيق ما دام مفتوحًا، ويفحص كل 30 ثانية. */
export function ReminderRunner() {
  const fired = useRef(new Set<string>())
  useEffect(() => {
    const tick = () => {
      for (const d of dueReminders(loadReminders(), loadPlace(), new Date(), fired.current)) { fired.current.add(d.tag); void notify(d.title, d.body, d.tag) }
    }
    tick(); const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [])
  return null
}

export default function Reminders() {
  const [s, setS] = useState<ReminderSettings>(loadReminders)
  const [perm, setPerm] = useState(notifPermission())
  const upd = (n: Partial<ReminderSettings>) => { const v = { ...s, ...n }; setS(v); saveReminders(v) }
  async function enable(n: Partial<ReminderSettings>) {
    if (perm !== 'granted') { const p = await askPermission(); setPerm(p); if (p !== 'granted') return }
    upd(n)
  }
  return (
    <>
      <p className="sub">تذكيرات لطيفة على هذا الجهاز فقط.</p>
      <p className="note">هذه التذكيرات تعمل والتطبيق مفتوح أو في الخلفية القريبة. لا نستطيع ضمان وصولها وهو مغلق تمامًا، فهذا يحتاج خادم إشعارات لا يوفره هذا الإصدار.</p>
      {perm === 'unsupported' && <p className="msg-err" role="alert">متصفحك لا يدعم الإشعارات. على آيفون ثبّت التطبيق على الشاشة الرئيسية أولًا.</p>}
      {perm === 'denied' && <p className="msg-err" role="alert">الإشعارات محظورة. فعّلها من إعدادات الموقع في المتصفح.</p>}
      <section className="panel stack">
        <label className="switch"><input type="checkbox" checked={s.prayers} onChange={e => e.target.checked ? void enable({ prayers: true }) : upd({ prayers: false })} /><span>تنبيه عند وقت كل صلاة</span></label>
        {s.prayers && <div className="field"><span>قبل الوقت بـ</span>
          <Chips<number> label="قبل الوقت" value={s.before} onChange={v => upd({ before: v })} options={[{ value: 0, label: 'عند الأذان' }, { value: 10, label: '10 دقائق' }, { value: 20, label: '20 دقيقة' }]} /></div>}
        <label className="switch"><input type="checkbox" checked={s.evening} onChange={e => e.target.checked ? void enable({ evening: true }) : upd({ evening: false })} /><span>مراجعة مسائية لليوم</span></label>
        {s.evening && <label className="field"><span>الوقت</span><input type="time" value={s.eveningAt} onChange={e => upd({ eveningAt: e.target.value || '21:00' })} /></label>}
      </section>
      <p className="muted small gap">تحتاج التذكيرات لتحديد موقعك حتى تُحسب مواقيت الصلاة.</p>
    </>
  )
}
