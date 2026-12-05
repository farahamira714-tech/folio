import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  AppData,
  ColorName,
  Exam,
  FocusSession,
  Habit,
  PlannerEvent,
  Playlist,
  Priority,
  Settings,
  Subject,
  SubjectColor,
  Task,
  WeeklyReview,
  YearIssue,
} from '../lib/types';
import { clearData, loadData, saveData } from '../lib/storage';
import { createEmpty } from '../lib/defaults';
import { todayKey } from '../lib/date';
import { uid } from '../lib/utils';

export interface StoreActions {
  addTask(input: { title: string; priority?: Priority; due?: string | null; subjectId?: string | null; color?: ColorName | null }): void;
  updateTask(id: string, patch: Partial<Task>): void;
  toggleTask(id: string): void;
  deleteTask(id: string): void;
  addEvent(e: Omit<PlannerEvent, 'id' | 'doneOn'>): void;
  updateEvent(id: string, patch: Partial<PlannerEvent>): void;
  deleteEvent(id: string): void;
  moveEvent(id: string, date: string): void;
  toggleEventDone(id: string, date: string): void;
  addHabit(name: string, color?: ColorName | null): void;
  renameHabit(id: string, name: string): void;
  setHabitColor(id: string, color: ColorName | null): void;
  deleteHabit(id: string): void;
  moveHabit(id: string, dir: -1 | 1): void;
  toggleHabit(id: string, date: string): void;
  logSession(s: Omit<FocusSession, 'date' | 'at'>): void;
  deleteSession(at: string): void;
  addVideo(id: string, title: string): void;
  renameVideo(id: string, title: string): void;
  removeVideo(id: string): void;
  updateSettings(patch: Partial<Settings>): void;
  addSubject(name: string, color: SubjectColor): void;
  updateSubject(id: string, patch: Partial<Subject>): void;
  /** Items tagged with the subject keep working, just untagged */
  deleteSubject(id: string): void;
  addExam(e: Omit<Exam, 'id'>): void;
  updateExam(id: string, patch: Partial<Exam>): void;
  deleteExam(id: string): void;
  saveReview(r: WeeklyReview): void;
  deleteReview(weekStart: string): void;
  addPlaylist(p: Omit<Playlist, 'id' | 'addedAt'>): string;
  renamePlaylist(id: string, name: string): void;
  removePlaylist(id: string): void;
  saveYearIssue(issue: YearIssue): void;
  /** Import: replace everything with a validated backup */
  replaceAll(data: AppData): void;
  resetAll(): void;
}

type Store = { data: AppData } & StoreActions;

const StoreContext = createContext<Store | null>(null);

const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData() ?? createEmpty());
  // After a reset, leave localStorage empty until the reader changes something
  const skipSave = useRef(false);

  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    saveData(data);
  }, [data]);

  const actions = useMemo<StoreActions>(() => {
    const set = setData;
    const mapTasks = (id: string, fn: (t: Task) => Task) =>
      set((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? fn(t) : t)) }));
    const mapEvents = (id: string, fn: (e: PlannerEvent) => PlannerEvent) =>
      set((d) => ({ ...d, events: d.events.map((e) => (e.id === id ? fn(e) : e)) }));
    const mapHabits = (id: string, fn: (h: Habit) => Habit) =>
      set((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? fn(h) : h)) }));
    const nowIso = () => new Date().toISOString();

    return {
      addTask: ({ title, priority = 'normal', due = null, subjectId = null, color = null }) =>
        set((d) => ({
          ...d,
          tasks: [{ id: uid(), title, priority, due, subjectId, color, done: false, doneAt: null, createdAt: nowIso() }, ...d.tasks],
        })),
      updateTask: (id, patch) => mapTasks(id, (t) => ({ ...t, ...patch })),
      toggleTask: (id) => mapTasks(id, (t) => ({ ...t, done: !t.done, doneAt: t.done ? null : nowIso() })),
      deleteTask: (id) => set((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),

      addEvent: (e) => set((d) => ({ ...d, events: [...d.events, { ...e, id: uid(), doneOn: [] }] })),
      updateEvent: (id, patch) => mapEvents(id, (e) => ({ ...e, ...patch })),
      deleteEvent: (id) => set((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) })),
      moveEvent: (id, date) => mapEvents(id, (e) => ({ ...e, date })),
      toggleEventDone: (id, date) => mapEvents(id, (e) => ({ ...e, doneOn: toggleIn(e.doneOn, date) })),

      addHabit: (name, color = null) =>
        set((d) => ({ ...d, habits: [...d.habits, { id: uid(), name, log: [], color, createdAt: nowIso() }] })),
      renameHabit: (id, name) => mapHabits(id, (h) => ({ ...h, name })),
      setHabitColor: (id, color) => mapHabits(id, (h) => ({ ...h, color })),
      deleteHabit: (id) => set((d) => ({ ...d, habits: d.habits.filter((h) => h.id !== id) })),
      moveHabit: (id, dir) =>
        set((d) => {
          const i = d.habits.findIndex((h) => h.id === id);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= d.habits.length) return d;
          const habits = [...d.habits];
          [habits[i], habits[j]] = [habits[j], habits[i]];
          return { ...d, habits };
        }),
      toggleHabit: (id, date) => mapHabits(id, (h) => ({ ...h, log: toggleIn(h.log, date) })),


      logSession: (s) => set((d) => ({ ...d, focus: [...d.focus, { ...s, date: todayKey(), at: nowIso() }] })),
      deleteSession: (at) => set((d) => ({ ...d, focus: d.focus.filter((f) => f.at !== at) })),

      addVideo: (id, title) =>
        set((d) =>
          d.videos.some((v) => v.id === id) ? d : { ...d, videos: [{ id, title, addedAt: nowIso() }, ...d.videos] },
        ),
      renameVideo: (id, title) => set((d) => ({ ...d, videos: d.videos.map((v) => (v.id === id ? { ...v, title } : v)) })),
      removeVideo: (id) => set((d) => ({ ...d, videos: d.videos.filter((v) => v.id !== id) })),
      updateSettings: (patch) => set((d) => ({ ...d, settings: { ...d.settings, ...patch } })),

      addSubject: (name, color) => set((d) => ({ ...d, subjects: [...d.subjects, { id: uid(), name, color }] })),
      updateSubject: (id, patch) => set((d) => ({ ...d, subjects: d.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)) })),
      deleteSubject: (id) =>
        set((d) => {
          const untag = <T extends { subjectId: string | null }>(x: T): T => (x.subjectId === id ? { ...x, subjectId: null } : x);
          return {
            ...d,
            subjects: d.subjects.filter((s) => s.id !== id),
            tasks: d.tasks.map(untag),
            events: d.events.map(untag),
            focus: d.focus.map(untag),
            exams: d.exams.map(untag),
          };
        }),

      addExam: (e) => set((d) => ({ ...d, exams: [...d.exams, { ...e, id: uid() }] })),
      updateExam: (id, patch) => set((d) => ({ ...d, exams: d.exams.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      deleteExam: (id) => set((d) => ({ ...d, exams: d.exams.filter((x) => x.id !== id) })),

      saveReview: (r) => set((d) => ({ ...d, reviews: [r, ...d.reviews.filter((x) => x.weekStart !== r.weekStart)] })),
      deleteReview: (weekStart) => set((d) => ({ ...d, reviews: d.reviews.filter((x) => x.weekStart !== weekStart) })),

      addPlaylist: (p) => {
        const id = uid();
        set((d) => ({ ...d, playlists: [{ ...p, id, addedAt: nowIso() }, ...d.playlists] }));
        return id;
      },
      renamePlaylist: (id, name) => set((d) => ({ ...d, playlists: d.playlists.map((p) => (p.id === id ? { ...p, name } : p)) })),
      removePlaylist: (id) => set((d) => ({ ...d, playlists: d.playlists.filter((p) => p.id !== id) })),

      saveYearIssue: (issue) =>
        set((d) => ({ ...d, yearIssues: [issue, ...d.yearIssues.filter((y) => y.year !== issue.year)].sort((a, b) => b.year - a.year) })),

      replaceAll: (next) => set(next),

      // Wipes localStorage and returns to a blank first launch (welcome screen included)
      resetAll: () => {
        clearData();
        skipSave.current = true;
        set(createEmpty());
      },
    };
  }, []);

  const value = useMemo(() => ({ data, ...actions }), [data, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
}
