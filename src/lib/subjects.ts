import type { AppData, Subject, SubjectColor } from './types';
import { startOfWeek, toKey } from './date';
import { PALETTE, edgeVar } from './palette';

/** Subjects share the item palette (lib/palette.ts) */
export const SUBJECT_COLORS: { id: SubjectColor; label: string }[] = PALETTE.map((p) => ({ id: p.id, label: p.label }));

export const subjectVar = (c: SubjectColor) => edgeVar(c);

export const findSubject = (subjects: Subject[], id: string | null | undefined) =>
  id ? subjects.find((s) => s.id === id) ?? null : null;

export interface SubjectTime {
  id: string | null;
  name: string;
  color: SubjectColor | null;
  seconds: number;
}

/** Study time per subject between two dates (inclusive), sorted by time; untagged time last */
export function timeBySubject(data: AppData, from: string, to: string): SubjectTime[] {
  const map = new Map<string | null, number>();
  for (const f of data.focus) {
    if (f.date < from || f.date > to) continue;
    const id = findSubject(data.subjects, f.subjectId)?.id ?? null;
    map.set(id, (map.get(id) ?? 0) + f.seconds);
  }
  return [...map.entries()]
    .map(([id, seconds]) => {
      const s = findSubject(data.subjects, id);
      return { id, name: s?.name ?? 'No subject', color: s?.color ?? null, seconds };
    })
    .sort((a, b) => (a.id === null ? 1 : b.id === null ? -1 : b.seconds - a.seconds));
}

export function thisWeekRange(ref = new Date()) {
  const s = startOfWeek(ref);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  return { from: toKey(s), to: toKey(e) };
}
