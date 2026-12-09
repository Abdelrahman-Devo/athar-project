import type { SupabaseClient } from '@supabase/supabase-js'
import { todayISO, type ISODate } from '../core/dates'
import type { PrayerKey } from '../core/prayer'
import type { Goal, GoalInput, Habit, HabitInput, HabitLog, JournalEntry, JournalFilter, JournalKind, PrayerLog, Profile, Store } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>

const mapHabit = (r: Row): Habit => ({ id: r.id, title: r.title, category: r.category ?? 'faith', days: r.days_of_week ?? [], timesPerDay: r.times_per_day, active: r.is_active, goalId: r.goal_id, createdAt: r.created_at })
const mapGoal = (r: Row): Goal => ({ id: r.id, title: r.title, note: r.description ?? '', status: r.status, createdAt: r.created_at })
const mapJournal = (r: Row): JournalEntry => ({ id: r.id, kind: r.kind, body: r.body, date: r.entry_date, createdAt: r.created_at })
const mapProfile = (r: Row): Profile => ({ id: r.id, displayName: r.display_name ?? '', onboarded: !!r.onboarded, focus: r.focus ?? [], role: r.role })

function ok<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

/** التخزين السحابي. الأمان الفعلي في سياسات RLS (supabase/schema.sql)؛ user_id يُرسل لأن السياسة تتحقق منه. */
export function createCloudStore(sb: SupabaseClient, userId: string): Store {
  const del = async (table: string, id: string) => { ok(await sb.from(table).delete().eq('id', id)) }
  return {
    mode: 'cloud',
    async getProfile() { return mapProfile(ok(await sb.from('profiles').select('*').eq('id', userId).single())) },
    async updateProfile(p) {
      const patch: Row = {}
      if (p.displayName !== undefined) patch.display_name = p.displayName
      if (p.onboarded !== undefined) patch.onboarded = p.onboarded
      if (p.focus !== undefined) patch.focus = p.focus
      return mapProfile(ok(await sb.from('profiles').update(patch).eq('id', userId).select().single()))
    },

    async listHabits() { return (ok(await sb.from('habits').select('*').order('created_at')) as Row[]).map(mapHabit) },
    async saveHabit(h: HabitInput) {
      const row = { user_id: userId, title: h.title, category: h.category, days_of_week: h.days, times_per_day: h.timesPerDay, is_active: h.active, goal_id: h.goalId }
      const q = h.id ? sb.from('habits').update(row).eq('id', h.id) : sb.from('habits').insert(row)
      return mapHabit(ok(await q.select().single()))
    },
    deleteHabit: id => del('habits', id),
    async listLogs(from: ISODate, to: ISODate): Promise<HabitLog[]> {
      const rows = ok(await sb.from('habit_logs').select('habit_id,log_date,count').gte('log_date', from).lte('log_date', to)) as Row[]
      return rows.map(r => ({ habitId: r.habit_id, date: r.log_date, count: r.count }))
    },
    async setLogCount(habitId, date, count) {
      if (count <= 0) { ok(await sb.from('habit_logs').delete().eq('habit_id', habitId).eq('log_date', date)); return }
      ok(await sb.from('habit_logs').upsert({ user_id: userId, habit_id: habitId, log_date: date, count }, { onConflict: 'habit_id,log_date' }))
    },

    async listPrayerLogs(from: ISODate, to: ISODate): Promise<PrayerLog[]> {
      const rows = ok(await sb.from('prayer_logs').select('prayer,log_date').gte('log_date', from).lte('log_date', to)) as Row[]
      return rows.map(r => ({ prayer: r.prayer as PrayerKey, date: r.log_date }))
    },
    async setPrayer(prayer: PrayerKey, date: ISODate, done: boolean) {
      if (!done) { ok(await sb.from('prayer_logs').delete().eq('prayer', prayer).eq('log_date', date)); return }
      ok(await sb.from('prayer_logs').upsert({ user_id: userId, prayer, log_date: date }, { onConflict: 'user_id,prayer,log_date' }))
    },

    async listGoals() { return (ok(await sb.from('goals').select('*').order('created_at', { ascending: false })) as Row[]).map(mapGoal) },
    async saveGoal(g: GoalInput) {
      const row = { user_id: userId, title: g.title, description: g.note, status: g.status }
      const q = g.id ? sb.from('goals').update(row).eq('id', g.id) : sb.from('goals').insert(row)
      return mapGoal(ok(await q.select().single()))
    },
    deleteGoal: id => del('goals', id),

    async listJournal(f: JournalFilter = {}) {
      let q = sb.from('reflections').select('*').order('entry_date', { ascending: false }).order('created_at', { ascending: false })
      if (f.kind) q = q.eq('kind', f.kind)
      const query = f.query?.trim().replace(/[%_,()]/g, '')
      if (query) q = q.ilike('body', `%${query}%`)
      return (ok(await q) as Row[]).map(mapJournal)
    },
    async addJournal(kind: JournalKind, body: string) {
      return mapJournal(ok(await sb.from('reflections').insert({ user_id: userId, kind, body, entry_date: todayISO() }).select().single()))
    },
    deleteJournal: id => del('reflections', id),

    async exportAll() {
      const [habits, logs, prayers, goals, journal] = await Promise.all([
        sb.from('habits').select('*'), sb.from('habit_logs').select('*'), sb.from('prayer_logs').select('*'), sb.from('goals').select('*'), sb.from('reflections').select('*')
      ])
      return { app: 'athar', version: 2, exportedAt: new Date().toISOString(), habits: ok(habits), logs: ok(logs), prayers: ok(prayers), goals: ok(goals), journal: ok(journal) }
    }
  }
}
