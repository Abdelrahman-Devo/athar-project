import type { Habit, HabitLog } from '../data/types'
import { dayOfWeek, type ISODate } from './dates'

export const isDue = (h: Habit, date: ISODate): boolean => h.active && h.days.includes(dayOfWeek(date))

export function countMap(logs: HabitLog[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const l of logs) m.set(`${l.habitId}|${l.date}`, l.count)
  return m
}
export const countOf = (m: Map<string, number>, habitId: string, date: ISODate): number => m.get(`${habitId}|${date}`) ?? 0

export interface HabitWeek { habit: Habit; due: number; done: number; cells: ('off' | 'miss' | 'part' | 'full')[] }

export function weekStats(habits: Habit[], logs: HabitLog[], days: ISODate[]): HabitWeek[] {
  const m = countMap(logs)
  return habits.filter(h => h.active).map(habit => {
    let due = 0, done = 0
    const cells = days.map(d => {
      if (!habit.days.includes(dayOfWeek(d))) return 'off' as const
      due++
      const c = countOf(m, habit.id, d)
      if (c >= habit.timesPerDay) { done++; return 'full' as const }
      return c > 0 ? 'part' as const : 'miss' as const
    })
    return { habit, due, done, cells }
  })
}
export const rate = (w: { due: number; done: number }[]): number => {
  const due = w.reduce((a, x) => a + x.due, 0)
  return due ? Math.round(w.reduce((a, x) => a + x.done, 0) / due * 100) : 0
}
