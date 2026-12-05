import type { AppData, Settings, SoundSettings } from './types';
import { todayKey } from './date';

export const DEFAULT_SOUND: SoundSettings = {
  master: 0.8,
  fadeOnBreak: true,
  levels: {
    rain: { on: false, volume: 0.6 },
    cafe: { on: false, volume: 0.5 },
    library: { on: false, volume: 0.5 },
    fireplace: { on: false, volume: 0.5 },
    forest: { on: false, volume: 0.5 },
    brown: { on: false, volume: 0.35 },
  },
};

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  focusLine: '',
  focusLineDate: todayKey(),
  work: 25,
  break: 5,
  longBreak: 15,
  rounds: 4,
  muted: false,
  theme: 'system',
  colorStyle: 'tinted',
  sound: DEFAULT_SOUND,
  lastBackupAt: null,
  backupNudgeDismissedAt: null,
  weeklyBannerDismissed: null,
  yearBannerDismissed: null,
  shareCredit: true,
};

/** A completely empty issue: what the app starts with on first launch and after a reset */
export function createEmpty(): AppData {
  return {
    version: 2,
    tasks: [],
    events: [],
    habits: [],
    focus: [],
    videos: [],
    subjects: [],
    exams: [],
    reviews: [],
    playlists: [],
    yearIssues: [],
    settings: { ...DEFAULT_SETTINGS, focusLineDate: todayKey() },
  };
}
