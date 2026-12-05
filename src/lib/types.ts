export type Priority = 'high' | 'normal' | 'low';
export type Repeat = 'none' | 'daily' | 'weekly';
export type Category = 'work' | 'study' | 'personal' | 'health' | 'social';

import type { ColorName } from './palette';
export type { ColorName } from './palette';

/** Subjects and items share the same curated 12-colour palette (lib/palette.ts) */
export type SubjectColor = ColorName;
export type ColorStyle = 'tinted' | 'outline' | 'bold';

export interface Subject {
  id: string;
  name: string;
  color: SubjectColor;
}

export interface PlannerEvent {
  id: string;
  title: string;
  /** YYYY-MM-DD — first occurrence for repeating events */
  date: string;
  /** HH:MM */
  start: string;
  end: string;
  category: Category;
  subjectId: string | null;
  color: ColorName | null;
  notes: string;
  repeat: Repeat;
  /** dates (YYYY-MM-DD) on which this block was checked off */
  doneOn: string[];
}

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  due: string | null;
  subjectId: string | null;
  color: ColorName | null;
  done: boolean;
  doneAt: string | null;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  /** dates (YYYY-MM-DD) the habit was kept */
  log: string[];
  color: ColorName | null;
  createdAt: string;
}

/** A finished study session (pomodoro focus round or logged stopwatch run) */
export interface FocusSession {
  date: string;
  seconds: number;
  subject: string;
  subjectId: string | null;
  taskId: string | null;
  at: string;
  kind: 'pomodoro' | 'stopwatch';
}

export interface SavedVideo {
  /** YouTube video ID (11 chars) */
  id: string;
  title: string;
  addedAt: string;
}

export interface Exam {
  id: string;
  title: string;
  date: string;
  time: string | null;
  subjectId: string | null;
  note: string;
}

export interface ReviewSnapshot {
  seconds: number;
  sessions: number;
  tasksDone: number;
  bestHabit: { name: string; streak: number } | null;
  bySubject: { name: string; color: SubjectColor | null; seconds: number }[];
  examsNext: { title: string; date: string }[];
}

export interface WeeklyReview {
  /** Monday of the reviewed week, YYYY-MM-DD */
  weekStart: string;
  wentWell: string;
  difficult: string;
  nextFocus: string;
  savedAt: string;
  snapshot: ReviewSnapshot;
}

export type MusicPlatform = 'spotify' | 'youtube' | 'soundcloud';

export interface Playlist {
  id: string;
  platform: MusicPlatform;
  /** iframe src */
  embed: string;
  /** the link the reader pasted */
  source: string;
  name: string;
  addedAt: string;
}

export interface YearStats {
  year: number;
  name: string;
  seconds: number;
  sessions: number;
  longestSession: number;
  topSubjects: { name: string; color: SubjectColor | null; seconds: number }[];
  peakHour: number | null;
  peakDay: number | null;
  personality: { title: string; blurb: string } | null;
  longestStreak: { name: string; days: number } | null;
  checkins: number;
  tasksDone: number;
  busiestTaskMonth: number | null;
  exams: number;
  monthSeconds: number[];
  bestMonth: number | null;
}

export interface YearIssue {
  year: number;
  savedAt: string;
  stats: YearStats;
}

export type SoundId = 'rain' | 'cafe' | 'library' | 'fireplace' | 'forest' | 'brown';

export interface SoundSettings {
  master: number;
  fadeOnBreak: boolean;
  levels: Record<SoundId, { on: boolean; volume: number }>;
}

export type ThemeChoice = 'system' | 'day' | 'night';

export interface Settings {
  name: string;
  focusLine: string;
  focusLineDate: string;
  /** Pomodoro durations, minutes */
  work: number;
  break: number;
  longBreak: number;
  /** Focus rounds before a long break */
  rounds: number;
  muted: boolean;
  theme: ThemeChoice;
  colorStyle: ColorStyle;
  sound: SoundSettings;
  lastBackupAt: string | null;
  backupNudgeDismissedAt: string | null;
  /** weekStart of the week whose Sunday banner was dismissed */
  weeklyBannerDismissed: string | null;
  /** year whose Year Issue banner was dismissed */
  yearBannerDismissed: number | null;
  /** print "Made with Folio · address" on images the reader downloads or shares */
  shareCredit: boolean;
}

export interface AppData {
  version: 2;
  tasks: Task[];
  events: PlannerEvent[];
  habits: Habit[];
  focus: FocusSession[];
  videos: SavedVideo[];
  subjects: Subject[];
  exams: Exam[];
  reviews: WeeklyReview[];
  playlists: Playlist[];
  yearIssues: YearIssue[];
  settings: Settings;
}
