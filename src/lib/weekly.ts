import type { AppData, ReviewSnapshot } from './types';
import { MONTHS, addDays, fromKey, isoWeek, startOfWeek, toKey, todayKey } from './date';
import { streak } from './habits';
import { timeBySubject } from './subjects';
import { upcomingExams } from './exams';

export const weekStartOf = (d = new Date()) => toKey(startOfWeek(d));
export const weekEndOf = (weekStart: string) => toKey(addDays(fromKey(weekStart), 6));
export const issueNumber = (weekStart: string) => isoWeek(fromKey(weekStart));

/** "30 Nov – 6 Dec" (months only where needed) */
export function weekLabel(weekStart: string) {
  const s = fromKey(weekStart);
  const e = addDays(s, 6);
  const sm = MONTHS[s.getMonth()].slice(0, 3);
  const em = MONTHS[e.getMonth()].slice(0, 3);
  return s.getMonth() === e.getMonth() ? `${s.getDate()}–${e.getDate()} ${em}` : `${s.getDate()} ${sm} – ${e.getDate()} ${em}`;
}

/** The numbers that make up an issue, computed from the data for one week */
export function buildSnapshot(data: AppData, weekStart: string): ReviewSnapshot {
  const end = weekEndOf(weekStart);
  const today = todayKey();
  const sessions = data.focus.filter((f) => f.date >= weekStart && f.date <= end);
  const tasksDone = data.tasks.filter((t) => {
    if (!t.done || !t.doneAt) return false;
    const k = toKey(new Date(t.doneAt));
    return k >= weekStart && k <= end;
  }).length;
  // streak as it stood at the end of the week (or today, for the current week)
  const ref = end < today ? end : today;
  let bestHabit: ReviewSnapshot['bestHabit'] = null;
  for (const h of data.habits) {
    const s = streak(h.log.filter((k) => k <= ref), ref);
    if (s > 0 && (!bestHabit || s > bestHabit.streak)) bestHabit = { name: h.name, streak: s };
  }
  const nextStart = toKey(addDays(fromKey(weekStart), 7));
  const nextEnd = toKey(addDays(fromKey(weekStart), 13));
  return {
    seconds: sessions.reduce((n, f) => n + f.seconds, 0),
    sessions: sessions.length,
    tasksDone,
    bestHabit,
    bySubject: timeBySubject(data, weekStart, end).map(({ name, color, seconds }) => ({ name, color, seconds })),
    examsNext: upcomingExams(data.exams, nextStart)
      .filter((x) => x.date <= nextEnd)
      .map((x) => ({ title: x.title, date: x.date })),
  };
}

export const isSunday = (d = new Date()) => d.getDay() === 0;
