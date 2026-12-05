import type { AppData } from './types';
import { normalize } from './storage';
import { saveFile } from './saveFile';
import { diffDays, toKey, todayKey } from './date';

const APP_ID = 'folio';
const BACKUP_VERSION = 2;

export interface BackupFile {
  app: typeof APP_ID;
  version: number;
  exportedAt: string;
  data: AppData;
}

export const backupFilename = (d = new Date()) => `folio-backup-${toKey(d)}.json`;

export function makeBackup(data: AppData): string {
  const file: BackupFile = { app: APP_ID, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
  return JSON.stringify(file, null, 2);
}

/** Saves a text file for the reader; resolves false if they declined it */
export const downloadText = (filename: string, text: string, type = 'application/json') => saveFile(filename, text, type);

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function summarize(d: AppData): string {
  const parts = [
    [d.tasks.length, 'task'],
    [d.events.length, 'planner event'],
    [d.habits.length, 'habit'],
    [d.focus.length, 'session'],
    [d.subjects.length, 'subject'],
    [d.exams.length, 'exam'],
    [d.reviews.length, 'weekly review'],
    [d.videos.length, 'saved video'],
    [d.playlists.length, 'playlist'],
    [d.yearIssues.length, 'Year Issue'],
  ] as [number, string, string?][];
  const text = parts.filter(([n]) => n > 0).map(([n, one, many]) => plural(n, one, many));
  return text.length ? text.join(', ') : 'an empty issue (settings only)';
}

export type ParseResult =
  | { ok: true; data: AppData; exportedAt: string | null; summary: string }
  | { ok: false; error: string };

export function parseBackup(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file isn’t valid JSON, so it can’t be a Folio backup.' };
  }
  const file = json as Partial<BackupFile> | null;
  if (!file || typeof file !== 'object' || file.app !== APP_ID || !file.data || typeof file.data !== 'object') {
    return { ok: false, error: 'This doesn’t look like a backup from Folio. Choose a file named folio-backup-….json.' };
  }
  if (typeof file.version !== 'number' || file.version > BACKUP_VERSION) {
    return { ok: false, error: 'This backup was made by a newer version of Folio and can’t be read here.' };
  }
  const d = file.data as unknown as Record<string, unknown>;
  // (older backups may also contain a "journal" list: it is ignored on import)
  for (const key of ['tasks', 'events', 'habits', 'focus', 'subjects', 'exams', 'reviews', 'videos', 'playlists', 'yearIssues']) {
    if (d[key] !== undefined && !Array.isArray(d[key])) return { ok: false, error: `The backup is damaged: “${key}” isn’t a list.` };
  }
  if (d.settings !== undefined && (typeof d.settings !== 'object' || d.settings === null)) {
    return { ok: false, error: 'The backup is damaged: its settings can’t be read.' };
  }
  const data = normalize(file.data);
  return { ok: true, data, exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : null, summary: summarize(data) };
}

const hasContent = (d: AppData) =>
  d.tasks.length + d.events.length + d.habits.length + d.focus.length + d.exams.length > 0;

/** Gentle dashboard reminder: there is something to lose and no backup for 14 days */
export function needsBackupNudge(d: AppData): boolean {
  if (!hasContent(d)) return false;
  const today = todayKey();
  const daysSince = (iso: string | null) => (iso ? diffDays(today, toKey(new Date(iso))) : Infinity);
  return daysSince(d.settings.lastBackupAt) >= 14 && daysSince(d.settings.backupNudgeDismissedAt) >= 14;
}
