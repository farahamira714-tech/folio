import type { AppData, FocusSession, Habit, PlannerEvent, Subject, Task, YearIssue } from './types';
import { DEFAULT_SETTINGS, DEFAULT_SOUND } from './defaults';
import { isColorName } from './palette';

const PREFIX = 'folio:';
export const STORAGE_KEY = `${PREFIX}v2`;

type LegacySession = Partial<FocusSession> & { minutes?: number };
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/**
 * Fills in every field added after a record was first saved, so older saves and
 * imported backups always match the current shape. Data from removed features (the old
 * journal) is simply not carried over, so it disappears from storage on the next save.
 */
export function normalize(raw: Partial<AppData>): AppData {
  const s = (raw.settings ?? {}) as Partial<AppData['settings']>;
  return {
    version: 2,
    tasks: arr<Task>(raw.tasks).map((t) => ({ ...t, subjectId: t.subjectId ?? null, color: isColorName(t.color) ? t.color : null })),
    events: arr<PlannerEvent>(raw.events).map((e) => ({
      ...e,
      subjectId: e.subjectId ?? null,
      color: isColorName(e.color) ? e.color : null,
      doneOn: e.doneOn ?? [],
    })),
    habits: arr<Habit>(raw.habits).map((h) => ({ ...h, color: isColorName(h.color) ? h.color : null })),
    focus: arr<LegacySession>(raw.focus).map(
      (f): FocusSession => ({
        date: f.date ?? '',
        seconds: f.seconds ?? Math.round((f.minutes ?? 0) * 60),
        subject: f.subject ?? '',
        subjectId: f.subjectId ?? null,
        taskId: f.taskId ?? null,
        at: f.at ?? new Date().toISOString(),
        kind: f.kind ?? 'pomodoro',
      }),
    ),
    videos: arr(raw.videos),
    subjects: arr<Subject>(raw.subjects).map((s) => ({ ...s, color: isColorName(s.color) ? s.color : 'slate' })),
    exams: arr(raw.exams),
    reviews: arr(raw.reviews),
    playlists: arr(raw.playlists),
    // older saves may carry journal fields inside Year Issues: drop them
    yearIssues: arr<YearIssue>(raw.yearIssues).map((y) => {
      const stats: Record<string, unknown> = { ...y.stats };
      delete stats.journalCount;
      delete stats.journalQuotes;
      return { ...y, stats: stats as unknown as YearIssue['stats'] };
    }),
    settings: {
      ...DEFAULT_SETTINGS,
      ...s,
      sound: {
        ...DEFAULT_SOUND,
        ...(s.sound ?? {}),
        levels: { ...DEFAULT_SOUND.levels, ...(s.sound?.levels ?? {}) },
      },
    },
  };
}

export function loadData(): AppData | null {
  if (typeof window === 'undefined') return null; // pre-rendering at build time: nothing saved yet
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppData;
    return parsed?.version === 2 ? normalize(parsed) : null;
  } catch {
    return null;
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked — the app keeps working in memory */
  }
}

/** Removes every Folio key from localStorage, including older versions */
export function clearData(): void {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage blocked */
  }
}
