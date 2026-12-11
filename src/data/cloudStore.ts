import type { SupabaseClient } from '@supabase/supabase-js'
import { todayISO, type ISODate } from '../core/dates'
import type { PrayerKey } from '../core/prayer'
import { mergePrefs, type Backup, type Goal, type GoalInput, type Habit, type HabitInput, type HabitLog, type JournalEntry, type JournalFilter, type JournalKind, type PrayerKind, type PrayerLog, type Profile, type Season, type SeasonInput, type SeasonPlan, type SeasonPlanInput, type Store } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>

const mapHabit = (r: Row): Habit => ({ id: r.id, title: r.title, category: r.category ?? 'faith', days: r.days_of_week ?? [], timesPerDay: r.times_per_day, unit: r.unit ?? '', step: r.step ?? 1, anchor: r.anchor ?? null, active: r.is_active, goalId: r.goal_id, createdAt: r.created_at })
const mapGoal = (r: Row): Goal => ({ id: r.id, title: r.title, note: r.description ?? '', status: r.status, createdAt: r.created_at })
const mapJournal = (r: Row): JournalEntry => ({ id: r.id, kind: r.kind, body: r.body, date: r.entry_date, createdAt: r.created_at })
const mapProfile = (r: Row): Profile => ({ id: r.id, displayName: r.display_name ?? '', onboarded: !!r.onboarded, focus: r.focus ?? [], role: r.role, prefs: mergePrefs(r.prefs) })
const mapSeason = (r: Row): Season => ({ id: r.id, title: r.title, intro: r.intro ?? '', goals: r.goals ?? [], source: r.source ?? '', startsOn: r.starts_on, endsOn: r.ends_on, status: r.status })
const mapPlan = (r: Row): SeasonPlan => ({ id: r.id, seasonId: r.season_id, title: r.title, description: r.description ?? '', durationDays: r.duration_days, suggestedHabits: r.suggested_habits ?? [], source: r.source ?? '', status: r.status })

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
      if (p.prefs !== undefined) patch.prefs = p.prefs
      return mapProfile(ok(await sb.from('profiles').update(patch).eq('id', userId).select().single()))
    },

    async listHabits() { return (ok(await sb.from('habits').select('*').order('created_at')) as Row[]).map(mapHabit) },
    async saveHabit(h: HabitInput) {
      const row = { user_id: userId, title: h.title, category: h.category, days_of_week: h.days, times_per_day: h.timesPerDay, unit: h.unit, step: h.step, anchor: h.anchor, is_active: h.active, goal_id: h.goalId }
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

    async listPrayerLogs(from: ISODate, to: ISODate, kind: PrayerKind = 'fard'): Promise<PrayerLog[]> {
      const rows = ok(await sb.from('prayer_logs').select('prayer,log_date,kind').eq('kind', kind).gte('log_date', from).lte('log_date', to)) as Row[]
      return rows.map(r => ({ prayer: r.prayer as PrayerKey, date: r.log_date, kind: r.kind as PrayerKind }))
    },
    async setPrayer(prayer: PrayerKey, date: ISODate, done: boolean, kind: PrayerKind = 'fard') {
      if (!done) { ok(await sb.from('prayer_logs').delete().eq('prayer', prayer).eq('log_date', date).eq('kind', kind)); return }
      ok(await sb.from('prayer_logs').upsert({ user_id: userId, prayer, log_date: date, kind }, { onConflict: 'user_id,prayer,log_date,kind' }))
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

    async exportAll(): Promise<Backup> {
      const [habits, logs, prayers, goals, journal, prof] = await Promise.all([
        sb.from('habits').select('*'), sb.from('habit_logs').select('habit_id,log_date,count'), sb.from('prayer_logs').select('prayer,log_date,kind'),
        sb.from('goals').select('*'), sb.from('reflections').select('*'), sb.from('profiles').select('*').eq('id', userId).single()
      ])
      return {
        app: 'athar', version: 3, exportedAt: new Date().toISOString(),
        habits: (ok(habits) as Row[]).map(mapHabit),
        logs: (ok(logs) as Row[]).map(r => ({ habitId: r.habit_id, date: r.log_date, count: r.count })),
        prayers: (ok(prayers) as Row[]).map(r => ({ prayer: r.prayer as PrayerKey, date: r.log_date, kind: r.kind as PrayerKind })),
        goals: (ok(goals) as Row[]).map(mapGoal), journal: (ok(journal) as Row[]).map(mapJournal), prefs: mapProfile(ok(prof)).prefs
      }
    },

    async listSeasons(all = false) {
      let q = sb.from('seasons').select('*').order('starts_on', { ascending: true, nullsFirst: false })
      if (!all) q = q.eq('status', 'published')
      return (ok(await q) as Row[]).map(mapSeason)
    },
    async listSeasonPlans(seasonId: string, all = false) {
      let q = sb.from('season_plans').select('*').eq('season_id', seasonId)
      if (!all) q = q.eq('status', 'published')
      return (ok(await q) as Row[]).map(mapPlan)
    },
    async saveSeason(s: SeasonInput) {
      const row = { title: s.title, intro: s.intro, goals: s.goals, source: s.source, starts_on: s.startsOn || null, ends_on: s.endsOn || null, status: s.status }
      const q = s.id ? sb.from('seasons').update(row).eq('id', s.id) : sb.from('seasons').insert(row)
      return mapSeason(ok(await q.select().single()))
    },
    deleteSeason: id => del('seasons', id),
    async savePlan(p: SeasonPlanInput) {
      const row = { season_id: p.seasonId, title: p.title, description: p.description, duration_days: p.durationDays, suggested_habits: p.suggestedHabits, source: p.source, status: p.status }
      const q = p.id ? sb.from('season_plans').update(row).eq('id', p.id) : sb.from('season_plans').insert(row)
      return mapPlan(ok(await q.select().single()))
    },
    deletePlan: id => del('season_plans', id)
  }
}
