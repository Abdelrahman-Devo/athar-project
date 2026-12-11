import type { Backup, Store } from './types'
import { mergePrefs } from './types'

/** يتحقق من أن الملف نسخة احتياطية من أثر (الإصدار 3) ويعيد البيانات أو يرمي خطأً بالعربية. */
export function parseBackup(text: string): Backup {
  let o: Partial<Backup>
  try { o = JSON.parse(text) } catch { throw new Error('الملف ليس بصيغة JSON صحيحة.') }
  if (!o || o.app !== 'athar') throw new Error('هذا الملف ليس نسخة احتياطية من أثر.')
  if (o.version !== 3) throw new Error('إصدار النسخة غير مدعوم. صدّر نسخة جديدة من التطبيق ثم أعد المحاولة.')
  const arr = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : [])
  return { app: 'athar', version: 3, exportedAt: String(o.exportedAt ?? ''), habits: arr(o.habits), logs: arr(o.logs), prayers: arr(o.prayers), goals: arr(o.goals), journal: arr(o.journal), prefs: mergePrefs(o.prefs) }
}

export interface ImportReport { habits: number; goals: number; logs: number; prayers: number; journal: number; skipped: number }

/**
 * يضيف محتوى النسخة إلى الحساب الحالي دون حذف شيء. العنصر المكرر (نفس العنوان) يُتخطى،
 * فاستيراد الملف مرتين لا يضاعف البيانات. يعمل مع أي Store فيعمل محليًا وسحابيًا.
 */
export async function importBackup(store: Store, b: Backup): Promise<ImportReport> {
  const r: ImportReport = { habits: 0, goals: 0, logs: 0, prayers: 0, journal: 0, skipped: 0 }
  const goalMap = new Map<string, string>(), habitMap = new Map<string, string>()

  const goals = await store.listGoals()
  for (const g of b.goals) {
    const ex = goals.find(x => x.title === g.title)
    if (ex) { goalMap.set(g.id, ex.id); r.skipped++; continue }
    const n = await store.saveGoal({ title: g.title, note: g.note, status: g.status }); goalMap.set(g.id, n.id); r.goals++
  }
  const habits = await store.listHabits()
  for (const h of b.habits) {
    const ex = habits.find(x => x.title === h.title && x.category === h.category)
    if (ex) { habitMap.set(h.id, ex.id); r.skipped++; continue }
    const n = await store.saveHabit({ title: h.title, category: h.category, days: h.days, timesPerDay: h.timesPerDay, unit: h.unit ?? '', step: h.step ?? 1, anchor: h.anchor ?? null, active: h.active, goalId: h.goalId ? goalMap.get(h.goalId) ?? null : null })
    habitMap.set(h.id, n.id); r.habits++
  }
  for (const l of b.logs) { const id = habitMap.get(l.habitId); if (id) { await store.setLogCount(id, l.date, l.count); r.logs++ } }
  for (const p of b.prayers) { await store.setPrayer(p.prayer, p.date, true, p.kind); r.prayers++ }

  const journal = await store.listJournal()
  for (const j of b.journal) {
    if (journal.some(x => x.body === j.body)) { r.skipped++; continue }
    await store.addJournal(j.kind, j.body); r.journal++
  }
  // العدّادات: نأخذ الأكبر حتى لا نُنقص ما سجّله المستخدم هنا
  const mine = (await store.getProfile()).prefs
  const q = { ...mine.qada }
  for (const k of Object.keys(q) as (keyof typeof q)[]) q[k] = Math.max(q[k], b.prefs.qada[k] ?? 0)
  const kh = b.prefs.khatma.pages + b.prefs.khatma.times * 604 > mine.khatma.pages + mine.khatma.times * 604 ? b.prefs.khatma : mine.khatma
  await store.updateProfile({ prefs: { qada: q, khatma: kh } })
  return r
}
