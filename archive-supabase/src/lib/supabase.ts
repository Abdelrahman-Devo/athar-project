import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const validUrl = (u?: string) => { try { return !!u && new URL(u).protocol.startsWith('http') } catch { return false } }
export const isConfigured = validUrl(url) && Boolean(anon?.trim())

// Only the public anon key is ever used in the browser. Security comes from RLS in schema.sql.
export const supabase = createClient(isConfigured ? url! : 'http://localhost', isConfigured ? anon! : 'missing', {
  auth: { persistSession: true, autoRefreshToken: true }
})

export type Profile = { id: string; display_name: string | null; role: 'user' | 'admin'; is_disabled: boolean; theme: 'light' | 'dark' }
export type Goal = { id: string; title: string; description: string | null; start_date: string; target_days: number | null; frequency: string; progress: number; status: 'active' | 'paused' | 'done' }
export type Habit = { id: string; title: string; days_of_week: number[]; times_per_day: number; is_active: boolean; goal_id: string | null }
export type HabitLog = { id: string; habit_id: string; log_date: string; count: number }
export type Reflection = { id: string; kind: string; body: string; entry_date: string }
