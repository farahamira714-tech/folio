import type { Exam } from './types';
import { diffDays, todayKey } from './date';

const order = (a: Exam, b: Exam) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99');

/** Today's and future exams, soonest first */
export const upcomingExams = (exams: Exam[], today = todayKey()) => exams.filter((e) => e.date >= today).sort(order);

/** Past exams, most recent first — they move here on their own the day after */
export const pastExams = (exams: Exam[], today = todayKey()) => exams.filter((e) => e.date < today).sort((a, b) => order(b, a));

export const examsOn = (exams: Exam[], key: string) => exams.filter((e) => e.date === key).sort(order);

export function daysUntil(date: string, today = todayKey()) {
  return diffDays(date, today);
}

/** "Today." / "Tomorrow." / null (show the number) */
export function countdownWord(days: number) {
  return days <= 0 ? 'Today.' : days === 1 ? 'Tomorrow.' : null;
}
