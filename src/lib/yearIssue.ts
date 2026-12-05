import type { AppData, YearStats } from './types';
import { MONTHS, WEEKDAYS, fromKey, toKey, weekdayIndex } from './date';
import { bestStreak } from './habits';
import { timeBySubject } from './subjects';

/** The Year Issue is out from 1 December to 31 January (January looks back at last year) */
export function yearIssueSeason(now = new Date()): number | null {
  if (now.getMonth() === 11) return now.getFullYear();
  if (now.getMonth() === 0) return now.getFullYear() - 1;
  return null;
}

export const MIN_SESSIONS = 3;

const PERSONALITIES = {
  owl: { title: 'The Night Owl', blurb: 'Your best pages were written after dark. The lamp knows your name.' },
  bird: { title: 'The Early Bird', blurb: 'You got to the desk before the day did. Coffee optional, momentum guaranteed.' },
  marathon: { title: 'The Marathoner', blurb: 'Long, unhurried sessions. You sit down and you stay down.' },
  sprint: { title: 'The Sprinter', blurb: 'Short, sharp bursts, many of them. Quick in, quick out, always back.' },
  comeback: { title: 'The Comeback Kid', blurb: 'You stepped away, then came back swinging. That return counts double.' },
  steady: { title: 'The Steady One', blurb: 'No drama, just showing up. Week after week, the pages kept turning.' },
};

export function computeYearStats(data: AppData, year: number): YearStats {
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const inYear = (k: string) => k >= from && k <= to;
  const sessions = data.focus.filter((f) => inYear(f.date));
  const seconds = sessions.reduce((n, f) => n + f.seconds, 0);

  // when sessions happened (by the hour they ended, weighted by length)
  const byHour = new Array(24).fill(0);
  const byDay = new Array(7).fill(0);
  const monthSeconds = new Array(12).fill(0);
  for (const f of sessions) {
    const at = new Date(f.at);
    byHour[at.getHours()] += f.seconds;
    byDay[weekdayIndex(fromKey(f.date))] += f.seconds;
    monthSeconds[fromKey(f.date).getMonth()] += f.seconds;
  }
  const argmax = (a: number[]) => (a.some((v) => v > 0) ? a.indexOf(Math.max(...a)) : null);

  // personality
  let personality: YearStats['personality'] = null;
  if (sessions.length >= MIN_SESSIONS) {
    const share = (pred: (h: number) => boolean) => byHour.reduce((n, v, h) => n + (pred(h) ? v : 0), 0) / Math.max(seconds, 1);
    const avg = seconds / sessions.length;
    const days = [...new Set(sessions.map((f) => f.date))].sort();
    let comeback = false;
    for (let i = 1; i < days.length; i++) {
      const gap = (fromKey(days[i]).getTime() - fromKey(days[i - 1]).getTime()) / 86400000;
      if (gap >= 14 && days.length - i >= 5) comeback = true;
    }
    if (share((h) => h >= 21 || h < 4) > 0.4) personality = PERSONALITIES.owl;
    else if (share((h) => h >= 4 && h < 9) > 0.4) personality = PERSONALITIES.bird;
    else if (avg >= 50 * 60) personality = PERSONALITIES.marathon;
    else if (avg <= 20 * 60 && sessions.length >= 10) personality = PERSONALITIES.sprint;
    else if (comeback) personality = PERSONALITIES.comeback;
    else personality = PERSONALITIES.steady;
  }

  // habits
  let longestStreak: YearStats['longestStreak'] = null;
  let checkins = 0;
  for (const h of data.habits) {
    const log = h.log.filter(inYear);
    checkins += log.length;
    const best = bestStreak(log);
    if (best > 0 && (!longestStreak || best > longestStreak.days)) longestStreak = { name: h.name, days: best };
  }

  // tasks
  const taskMonths = new Array(12).fill(0);
  let tasksDone = 0;
  for (const t of data.tasks) {
    if (!t.done || !t.doneAt) continue;
    const k = toKey(new Date(t.doneAt));
    if (!inYear(k)) continue;
    tasksDone++;
    taskMonths[fromKey(k).getMonth()]++;
  }

  return {
    year,
    name: data.settings.name,
    seconds,
    sessions: sessions.length,
    longestSession: sessions.reduce((m, f) => Math.max(m, f.seconds), 0),
    topSubjects: timeBySubject(data, from, to)
      .filter((s) => s.id !== null)
      .slice(0, 3)
      .map(({ name, color, seconds: s }) => ({ name, color, seconds: s })),
    peakHour: argmax(byHour),
    peakDay: argmax(byDay),
    personality,
    longestStreak,
    checkins,
    tasksDone,
    busiestTaskMonth: tasksDone ? argmax(taskMonths) : null,
    exams: data.exams.filter((x) => inYear(x.date)).length,
    monthSeconds,
    bestMonth: argmax(monthSeconds),
  };
}

export const enoughPages = (s: YearStats) => s.sessions >= MIN_SESSIONS;

/** A light, original comparison for the total study time */
export function timeComparison(seconds: number): string {
  const hours = seconds / 3600;
  if (hours >= 48) return `That’s ${Math.round(hours / 24)} whole days, back to back.`;
  if (hours >= 6) return `That’s about ${Math.round(hours / 2)} feature films — minus the popcorn.`;
  if (hours >= 1) return `That’s roughly ${Math.max(2, Math.round((hours * 60) / 3.5))} songs on repeat.`;
  return 'Every minute counts. These ones did.';
}

export const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;
export const dayLabel = (d: number) => WEEKDAYS[d];
export const monthLabel = (m: number) => MONTHS[m];
