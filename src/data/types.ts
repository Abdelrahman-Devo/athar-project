import type { ISODate } from '../core/dates'
import type { PrayerKey } from '../core/prayer'

export interface Khatma { pages: number; times: number; startedOn: string | null; days: number }
/** تفضيلات وعدّادات شخصية تُحفظ مع الملف الشخصي. */
export interface Prefs { qada: Record<PrayerKey, number>; khatma: Khatma }
export const KHATMA_PAGES = 604 // صفحات المصحف في طبعة المدينة
export const blankPrefs = (): Prefs => ({ qada: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, khatma: { pages: 0, times: 0, startedOn: null, days: 30 } })
export const mergePrefs = (p?: Partial<Prefs> | null): Prefs => { const b = blankPrefs(); return { qada: { ...b.qada, ...(p?.qada ?? {}) }, khatma: { ...b.khatma, ...(p?.khatma ?? {}) } } }
export interface Profile { id: string; displayName: string; onboarded: boolean; focus: string[]; role: 'user' | 'admin'; prefs: Prefs }
export type HabitCategory = 'faith' | 'life'
export const CATEGORY_LABEL: Record<HabitCategory, string> = { faith: 'عادات إيمانية', life: 'عادات الحياة' }
export interface Habit { id: string; title: string; category: HabitCategory; days: number[]; timesPerDay: number; unit: string; step: number; anchor: PrayerKey | null; active: boolean; goalId: string | null; createdAt: string }
export type HabitInput = Omit<Habit, 'id' | 'createdAt'> & { id?: string }
export type PrayerKind = 'fard' | 'sunnah'
export interface PrayerLog { prayer: PrayerKey; date: ISODate; kind: PrayerKind }
export interface Season { id: string; title: string; intro: string; goals: string[]; source: string; startsOn: string | null; endsOn: string | null; status: 'draft' | 'published' }
export type SeasonInput = Omit<Season, 'id'> & { id?: string }
export interface SuggestedHabit { title: string; category: HabitCategory; timesPerDay: number; unit?: string }
export interface SeasonPlan { id: string; seasonId: string; title: string; description: string; durationDays: number | null; suggestedHabits: SuggestedHabit[]; source: string; status: 'draft' | 'published' }
export type SeasonPlanInput = Omit<SeasonPlan, 'id'> & { id?: string }
/** نسخة احتياطية موحّدة بين الوضعين المحلي والسحابي. */
export interface Backup { app: 'athar'; version: 3; exportedAt: string; habits: Habit[]; logs: HabitLog[]; prayers: PrayerLog[]; goals: Goal[]; journal: JournalEntry[]; prefs: Prefs }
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
  updateProfile(p: Partial<Pick<Profile, 'displayName' | 'onboarded' | 'focus' | 'prefs'>>): Promise<Profile>
  listHabits(): Promise<Habit[]>
  saveHabit(h: HabitInput): Promise<Habit>
  deleteHabit(id: string): Promise<void>
  listLogs(from: ISODate, to: ISODate): Promise<HabitLog[]>
  setLogCount(habitId: string, date: ISODate, count: number): Promise<void>
  listPrayerLogs(from: ISODate, to: ISODate, kind?: PrayerKind): Promise<PrayerLog[]>
  setPrayer(prayer: PrayerKey, date: ISODate, done: boolean, kind?: PrayerKind): Promise<void>
  listGoals(): Promise<Goal[]>
  saveGoal(g: GoalInput): Promise<Goal>
  deleteGoal(id: string): Promise<void>
  listJournal(f?: JournalFilter): Promise<JournalEntry[]>
  addJournal(kind: JournalKind, body: string): Promise<JournalEntry>
  deleteJournal(id: string): Promise<void>
  exportAll(): Promise<Backup>
  /** المواسم المنشورة (سحابي فقط؛ محليًا قائمة فارغة). */
  listSeasons(all?: boolean): Promise<Season[]>
  listSeasonPlans(seasonId: string, all?: boolean): Promise<SeasonPlan[]>
  /** إدارة المواسم: للمدير فقط وتفرضه RLS. */
  saveSeason?(s: SeasonInput): Promise<Season>
  deleteSeason?(id: string): Promise<void>
  savePlan?(p: SeasonPlanInput): Promise<SeasonPlan>
  deletePlan?(id: string): Promise<void>
  /** محلي فقط: مسح كل البيانات. */
  wipe?(): Promise<void>
}
