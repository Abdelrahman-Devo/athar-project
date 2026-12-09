import type { ISODate } from '../core/dates'
import type { PrayerKey } from '../core/prayer'

export interface Profile { id: string; displayName: string; onboarded: boolean; focus: string[]; role: 'user' | 'admin' }
export type HabitCategory = 'faith' | 'life'
export const CATEGORY_LABEL: Record<HabitCategory, string> = { faith: 'عادات إيمانية', life: 'عادات الحياة' }
export interface Habit { id: string; title: string; category: HabitCategory; days: number[]; timesPerDay: number; active: boolean; goalId: string | null; createdAt: string }
export type HabitInput = Omit<Habit, 'id' | 'createdAt'> & { id?: string }
export interface PrayerLog { prayer: PrayerKey; date: ISODate }
export interface HabitLog { habitId: string; date: ISODate; count: number }
export type GoalStatus = 'active' | 'paused' | 'done'
export interface Goal { id: string; title: string; note: string; status: GoalStatus; createdAt: string }
export type GoalInput = Omit<Goal, 'id' | 'createdAt'> & { id?: string }
export type JournalKind = 'achievement' | 'reflection' | 'lesson' | 'moment' | 'change'
export interface JournalEntry { id: string; kind: JournalKind; body: string; date: ISODate; createdAt: string }
export interface JournalFilter { kind?: JournalKind; query?: string }

export const JOURNAL_KINDS: Record<JournalKind, string> = {
  achievement: 'إنجاز', reflection: 'تأمل', lesson: 'درس', moment: 'موقف', change: 'تغيير لاحظته'
}

/** كل ما تحتاجه الواجهة من التخزين. لها تنفيذان: محلي (localStorage) وسحابي (Supabase). */
export interface Store {
  readonly mode: 'local' | 'cloud'
  getProfile(): Promise<Profile>
  updateProfile(p: Partial<Pick<Profile, 'displayName' | 'onboarded' | 'focus'>>): Promise<Profile>
  listHabits(): Promise<Habit[]>
  saveHabit(h: HabitInput): Promise<Habit>
  deleteHabit(id: string): Promise<void>
  listLogs(from: ISODate, to: ISODate): Promise<HabitLog[]>
  setLogCount(habitId: string, date: ISODate, count: number): Promise<void>
  listPrayerLogs(from: ISODate, to: ISODate): Promise<PrayerLog[]>
  setPrayer(prayer: PrayerKey, date: ISODate, done: boolean): Promise<void>
  listGoals(): Promise<Goal[]>
  saveGoal(g: GoalInput): Promise<Goal>
  deleteGoal(id: string): Promise<void>
  listJournal(f?: JournalFilter): Promise<JournalEntry[]>
  addJournal(kind: JournalKind, body: string): Promise<JournalEntry>
  deleteJournal(id: string): Promise<void>
  exportAll(): Promise<unknown>
  /** محلي فقط: مسح كل البيانات. */
  wipe?(): Promise<void>
}
