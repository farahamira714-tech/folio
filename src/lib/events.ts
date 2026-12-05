import type { Category, PlannerEvent, Task } from './types';
import { addDays, fromKey, toKey, weekdayIndex } from './date';

export const CATEGORIES: Category[] = ['work', 'study', 'personal', 'health', 'social'];

export function occursOn(e: PlannerEvent, key: string): boolean {
  if (e.repeat === 'none') return e.date === key;
  if (key < e.date) return false;
  if (e.repeat === 'daily') return true;
  return weekdayIndex(fromKey(key)) === weekdayIndex(fromKey(e.date));
}

export function eventsOn(events: PlannerEvent[], key: string): PlannerEvent[] {
  return events.filter((e) => occursOn(e, key)).sort((a, b) => a.start.localeCompare(b.start));
}

export const isDoneOn = (e: PlannerEvent, key: string) => e.doneOn.includes(key);

export const tasksDue = (tasks: Task[], key: string) => tasks.filter((t) => t.due === key);

/**
 * Activity per day for the year heat-map: tasks due + one-off and weekly events.
 * Daily routines are left out so they don't flatten the map.
 */
export function yearActivity(tasks: Task[], events: PlannerEvent[], year: number): Map<string, number> {
  const map = new Map<string, number>();
  const bump = (k: string) => map.set(k, (map.get(k) ?? 0) + 1);
  const prefix = `${year}-`;
  for (const t of tasks) if (t.due?.startsWith(prefix)) bump(t.due);
  for (const e of events) {
    if (e.repeat === 'none') {
      if (e.date.startsWith(prefix)) bump(e.date);
    } else if (e.repeat === 'weekly') {
      let d = fromKey(e.date);
      const end = new Date(year, 11, 31);
      while (d <= end) {
        if (d.getFullYear() === year) bump(toKey(d));
        d = addDays(d, 7);
      }
    }
  }
  return map;
}

/** Greedy lane layout for overlapping blocks in the day view */
export function layoutLanes<T extends { start: string; end: string }>(items: T[]) {
  const sorted = [...items].sort((a, b) => a.start.localeCompare(b.start));
  const laneEnds: string[] = [];
  const placed = sorted.map((item) => {
    let lane = laneEnds.findIndex((end) => end <= item.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.end);
    } else laneEnds[lane] = item.end;
    return { item, lane };
  });
  return { placed, lanes: Math.max(1, laneEnds.length) };
}
