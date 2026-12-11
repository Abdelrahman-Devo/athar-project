import { useEffect, useState } from 'react'
import { useData, useQuery } from '../data/DataContext'
import { getSessionApi } from '../auth/AuthGate'
import { applyTheme, getTheme, type ThemePref } from '../core/theme'
import { Chips } from '../ui/kit'
import { importBackup, parseBackup } from '../data/backup'

export default function Account() {
  const { store, bump } = useData()
  const profile = useQuery(s => s.getProfile())
  const [name, setName] = useState('')
  const [theme, setTheme] = useState<ThemePref>(getTheme())
  const [msg, setMsg] = useState('')
  const api = getSessionApi()
  useEffect(() => { if (profile.data) setName(profile.data.displayName) }, [profile.data])

  const saveName = () => { if (profile.data && name.trim() !== profile.data.displayName) void store.updateProfile({ displayName: name.trim() }).then(bump).catch((e: unknown) => setMsg(e instanceof Error ? e.message : 'تعذر الحفظ')) }
  async function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await store.exportAll(), null, 1)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = `athar-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function importData(f: File | undefined) {
    if (!f) return
    setMsg('')
    try {
      const r = await importBackup(store, parseBackup(await f.text())); bump()
      setMsg(`تم الاستيراد: ${r.habits} عادات، ${r.goals} أهداف، ${r.logs} سجلات، ${r.prayers} صلوات، ${r.journal} تدوينات. تخطّينا ${r.skipped} مكررة.`)
    } catch (e) { setMsg(e instanceof Error ? e.message : 'تعذر الاستيراد') }
  }
  return (
    <>
      <section className="panel stack">
        <label className="field"><span>الاسم</span><input value={name} onChange={e => setName(e.target.value)} onBlur={saveName} maxLength={40} /></label>
        {api.email && <p className="muted" dir="ltr">{api.email}</p>}
      </section>
      <h2 className="sec">المظهر</h2>
      <Chips label="المظهر" value={theme} onChange={v => { setTheme(v); applyTheme(v) }} options={[{ value: 'system', label: 'تلقائي' }, { value: 'light', label: 'فاتح' }, { value: 'dark', label: 'داكن' }]} />
      <h2 className="sec">بياناتك</h2>
      <section className="panel stack">
        {store.mode === 'local'
          ? <p className="muted">أنت تستخدم أثر في <b>الوضع المحلي</b>: بياناتك على هذا الجهاز فقط، ولا تُرسل لأي خادم. إن مسحت بيانات المتصفح ستضيع، فاحتفظ بنسخة احتياطية.</p>
          : <p className="muted">بياناتك محفوظة في حسابك ولا يراها غيرك.</p>}
        <button className="btn ghost block" onClick={() => void exportData()}>تصدير نسخة احتياطية</button>
        <label className="btn ghost block">استيراد نسخة احتياطية<input type="file" accept="application/json,.json" hidden onChange={e => { void importData(e.target.files?.[0]); e.target.value = '' }} /></label>
        {store.wipe && <button className="btn danger block" onClick={() => { if (confirm('سيتم مسح كل بياناتك من هذا الجهاز نهائيًا. متأكد؟')) void store.wipe!().then(() => { bump(); window.location.hash = '/today' }) }}>مسح كل البيانات</button>}
        {store.mode === 'cloud' && <button className="btn ghost block" onClick={() => void api.signOut()}>تسجيل الخروج</button>}
        {msg && <p className="msg-err" role="alert">{msg}</p>}
      </section>
    </>
  )
}
