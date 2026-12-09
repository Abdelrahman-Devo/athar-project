import { todayISO, type ISODate } from '../core/dates'
import type { PrayerKey } from '../core/prayer'
import type { Goal, GoalInput, Habit, HabitInput, HabitLog, JournalEntry, JournalFilter, JournalKind, PrayerLog, Profile, Store } from './types'

const KEY = 'athar:v2'
const OLD_KEY = 'athar-v1' // بيانات النسخة الثابتة القديمة على نفس النطاق

interface Doc {
  profile: Pick<Profile, 'displayName' | 'onboarded' | 'focus'>
  habits: Habit[]
  logs: Record<string, number> // `${habitId}|${date}` → count
  prayers: string[] // `${prayer}|${date}` لكل صلاة أُدّيت
  goals: Goal[]
  journal: JournalEntry[]
}
const blank = (): Doc => ({ profile: { displayName: '', onboarded: false, focus: [] }, habits: [], logs: {}, prayers: [], goals: [], journal: [] })
const uid = (): string => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))

function migrateOld(raw: string): Doc | null {
  try {
    const o = JSON.parse(raw)
    const d = blank(), now = new Date().toISOString()
    d.profile.displayName = typeof o.name === 'string' ? o.name : ''
    for (const h of o.habits ?? []) d.habits.push({ id: String(h.id), title: String(h.title), category: 'faith', days: h.days ?? [0, 1, 2, 3, 4, 5, 6], timesPerDay: h.times ?? 1, active: h.active !== false, goalId: null, createdAt: now })
    for (const [date, m] of Object.entries<Record<string, number>>(o.logs ?? {})) for (const [hid, c] of Object.entries(m)) d.logs[`${hid}|${date}`] = c
    for (const g of o.goals ?? []) d.goals.push({ id: String(g.id), title: String(g.title), note: g.desc ?? '', status: g.status ?? 'active', createdAt: now })
    for (const j of o.journal ?? []) d.journal.push({ id: String(j.id), kind: j.kind, body: String(j.body), date: j.date ?? todayISO(), createdAt: now })
    d.profile.onboarded = d.habits.length > 0
    return d
  } catch { return null }
}

export function createLocalStore(): Store {
  let mem: Doc | null = null
  const load = (): Doc => {
    if (mem) return mem
    try {
      const s = localStorage.getItem(KEY)
      if (s) { const d: Doc = { ...blank(), ...JSON.parse(s) }; d.habits.forEach(h => { h.category ??= 'faith' }); return (mem = d) }
      const old = localStorage.getItem(OLD_KEY)
      if (old) { const m = migrateOld(old); if (m) return (mem = m) }
    } catch { /* التخزين غير متاح */ }
    return (mem = blank())
  }
  const save = (): void => { try { localStorage.setItem(KEY, JSON.stringify(mem)) } catch { /* يبقى في الذاكرة */ } }
  const profile = (): Profile => ({ id: 'local', role: 'user', ...load().profile })

  return {
    mode: 'local',
    async getProfile() { return profile() },
    async updateProfile(p) { const d = load(); Object.assign(d.profile, p); save(); return profile() },

    async listHabits() { return [...load().habits].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) },
    async saveHabit(h: HabitInput) {
      const d = load()
      const ex = h.id ? d.habits.find(x => x.id === h.id) : undefined
      if (ex) { Object.assign(ex, h); save(); return ex }
      const n: Habit = { ...h, id: uid(), createdAt: new Date().toISOString() }
      d.habits.push(n); save(); return n
    },
    async deleteHabit(id) {
      const d = load()
      d.habits = d.habits.filter(h => h.id !== id)
      for (const k of Object.keys(d.logs)) if (k.startsWith(id + '|')) delete d.logs[k]
      save()
    },
    async listLogs(from: ISODate, to: ISODate): Promise<HabitLog[]> {
      return Object.entries(load().logs).map(([k, count]) => { const [habitId, date] = k.split('|'); return { habitId, date, count } })
        .filter(l => l.date >= from && l.date <= to)
    },
    async setLogCount(habitId, date, count) {
      const d = load(), k = `${habitId}|${date}`
      if (count > 0) d.logs[k] = count; else delete d.logs[k]
      save()
    },

    async listPrayerLogs(from: ISODate, to: ISODate): Promise<PrayerLog[]> {
      return load().prayers.map(k => { const [prayer, date] = k.split('|'); return { prayer: prayer as PrayerKey, date } }).filter(l => l.date >= from && l.date <= to)
    },
    async setPrayer(prayer: PrayerKey, date: ISODate, done: boolean) {
      const d = load(), k = `${prayer}|${date}`, has = d.prayers.includes(k)
      if (done && !has) d.prayers.push(k); else if (!done && has) d.prayers = d.prayers.filter(x => x !== k)
      save()
    },

    async listGoals() { return [...load().goals].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) },
    async saveGoal(g: GoalInput) {
      const d = load()
      const ex = g.id ? d.goals.find(x => x.id === g.id) : undefined
      if (ex) { Object.assign(ex, g); save(); return ex }
      const n: Goal = { ...g, id: uid(), createdAt: new Date().toISOString() }
      d.goals.push(n); save(); return n
    },
    async deleteGoal(id) {
      const d = load()
      d.goals = d.goals.filter(g => g.id !== id)
      d.habits.forEach(h => { if (h.goalId === id) h.goalId = null })
      save()
    },

    async listJournal(f: JournalFilter = {}) {
      const q = f.query?.trim()
      return load().journal.filter(j => (!f.kind || j.kind === f.kind) && (!q || j.body.includes(q)))
        .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
    },
    async addJournal(kind: JournalKind, body: string) {
      const n: JournalEntry = { id: uid(), kind, body, date: todayISO(), createdAt: new Date().toISOString() }
      load().journal.push(n); save(); return n
    },
    async deleteJournal(id) { const d = load(); d.journal = d.journal.filter(j => j.id !== id); save() },

    async exportAll() { return { app: 'athar', version: 2, exportedAt: new Date().toISOString(), ...load() } },
    async wipe() { mem = blank(); save() }
  }
}
