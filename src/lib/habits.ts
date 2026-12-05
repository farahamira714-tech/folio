import type { Habit } from './types';
import { addDays, fromKey, pad, toKey, todayKey } from './date';

/** Consecutive days kept, ending today (or yesterday if today isn't checked yet) */
export function streak(log: string[], today = todayKey()): number {
  const set = new Set(log);
  let d = fromKey(today);
  if (!set.has(today)) d = addDays(d, -1);
  let n = 0;
  while (set.has(toKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(log: string[]): number {
  const sorted = [...new Set(log)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of sorted) {
    run = prev && toKey(addDays(fromKey(prev), 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

/** Share of habit-days kept so far this month (0–1) */
export function monthCompletion(habits: Habit[], ref = new Date()): number {
  if (!habits.length) return 0;
  const prefix = `${ref.getFullYear()}-${pad(ref.getMonth() + 1)}-`;
  const today = toKey(ref);
  let done = 0;
  for (const h of habits) for (const k of h.log) if (k.startsWith(prefix) && k <= today) done++;
  return Math.min(1, done / (habits.length * ref.getDate()));
}
