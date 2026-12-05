import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from './useStore';
import { pad } from '../lib/date';

/**
 * The app's single timer system: a stopwatch and a pomodoro cycle.
 * It lives above the router, so a session keeps running across pages.
 */

export type TimerMode = 'stopwatch' | 'pomodoro';
export type Phase = 'focus' | 'short' | 'long';
export type MomentKind = 'start' | 'half' | 'break' | 'breakEnd' | 'end';
export interface Moment {
  kind: MomentKind;
  id: number;
}

interface TimerApi {
  mode: TimerMode;
  phase: Phase;
  running: boolean;
  /** seconds elapsed in the current run */
  elapsed: number;
  /** pomodoro: seconds in the current phase */
  total: number;
  /** what the big numerals show: elapsed (stopwatch) or remaining (pomodoro) */
  display: number;
  /** pomodoro round within the cycle, 1-based */
  round: number;
  rounds: number;
  subject: string;
  taskId: string | null;
  /** the latest key moment, for the motivational line */
  moment: Moment | null;
  muted: boolean;
  setMode(m: TimerMode): void;
  setPhase(p: Phase): void;
  start(): void;
  pause(): void;
  toggle(): void;
  reset(): void;
  /** stopwatch: log the run and reset */
  finish(): void;
  /** pomodoro: move to the next phase without logging */
  skip(): void;
  setSubject(s: string): void;
  linkTask(id: string | null): void;
  subjectId: string | null;
  setSubjectId(id: string | null): void;
  setMuted(m: boolean): void;
}

const TimerContext = createContext<TimerApi | null>(null);

export function formatClock(s: number, forceHours = false): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return forceHours || h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export const PHASE_LABEL: Record<Phase, string> = { focus: 'Focus', short: 'Short break', long: 'Long break' };

/** Soft two-note chime, synthesised so no audio file is needed */
function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [523.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.28;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.15);
    });
    window.setTimeout(() => ctx.close(), 2000);
  } catch {
    /* audio unavailable */
  }
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const { data, logSession, updateSettings } = useStore();
  const s = data.settings;
  const minutes: Record<Phase, number> = { focus: s.work, short: s.break, long: s.longBreak };

  const [mode, setModeState] = useState<TimerMode>('pomodoro');
  const [phase, setPhaseState] = useState<Phase>('focus');
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [accMs, setAccMs] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [subject, setSubject] = useState('');
  const [taskId, setTaskId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [moment, setMoment] = useState<Moment | null>(null);
  const halfSaid = useRef(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick((x) => x + 1), 250);
    return () => window.clearInterval(id);
  }, [running]);

  const elapsedMs = accMs + (running && startedAt ? Date.now() - startedAt : 0);
  const elapsed = Math.floor(elapsedMs / 1000);
  const total = minutes[phase] * 60;
  const display = mode === 'stopwatch' ? elapsed : Math.max(0, total - elapsed);
  const rounds = Math.max(1, s.rounds);
  const round = phase === 'focus' ? (completed % rounds) + 1 : completed % rounds === 0 ? rounds : completed % rounds;

  const say = (kind: MomentKind) => setMoment({ kind, id: Date.now() + Math.random() });
  const ring = () => {
    if (!s.muted) chime();
  };
  const clearRun = () => {
    setRunning(false);
    setStartedAt(null);
    setAccMs(0);
    halfSaid.current = false;
  };
  const nextBreak = (done: number): Phase => (done % rounds === 0 ? 'long' : 'short');

  // Pomodoro: halfway line and end of phase
  useEffect(() => {
    if (mode !== 'pomodoro' || !running) return;
    if (phase === 'focus' && !halfSaid.current && elapsed >= total / 2 && elapsed < total) {
      halfSaid.current = true;
      say('half');
    }
    if (elapsed >= total) {
      clearRun();
      ring();
      if (phase === 'focus') {
        logSession({ seconds: total, subject: subject.trim(), subjectId, taskId, kind: 'pomodoro' });
        const done = completed + 1;
        setCompleted(done);
        setPhaseState(nextBreak(done));
        say('end');
      } else {
        setPhaseState('focus');
        say('breakEnd');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, running, mode, phase, total]);

  // Tab title shows the clock while running
  useEffect(() => {
    document.title = running
      ? `${formatClock(display)} · ${mode === 'stopwatch' ? 'Stopwatch' : PHASE_LABEL[phase]} — Folio`
      : 'Folio';
  }, [running, display, mode, phase]);

  const start = () => {
    if (running) return;
    if (elapsedMs === 0) say(mode === 'stopwatch' || phase === 'focus' ? 'start' : 'break');
    setStartedAt(Date.now());
    setRunning(true);
  };
  const pause = () => {
    if (!running) return;
    setAccMs(elapsedMs);
    setRunning(false);
    setStartedAt(null);
  };

  const api: TimerApi = {
    mode,
    phase,
    running,
    elapsed,
    total,
    display,
    round,
    rounds,
    subject,
    taskId,
    moment,
    muted: s.muted,
    setMode: (m) => {
      if (running || m === mode) return;
      clearRun();
      setModeState(m);
    },
    setPhase: (p) => {
      clearRun();
      setPhaseState(p);
    },
    start,
    pause,
    toggle: () => (running ? pause() : start()),
    reset: clearRun,
    finish: () => {
      if (elapsed >= 60) {
        logSession({ seconds: elapsed, subject: subject.trim(), subjectId, taskId, kind: 'stopwatch' });
        ring();
        say('end');
      }
      clearRun();
    },
    skip: () => {
      clearRun();
      setPhaseState(phase === 'focus' ? nextBreak(completed + 1) : 'focus');
    },
    setSubject: (v) => {
      setSubject(v);
      // Editing the text by hand unlinks the task it came from
      if (taskId && v !== data.tasks.find((t) => t.id === taskId)?.title) setTaskId(null);
    },
    linkTask: (id) => {
      setTaskId(id);
      const t = data.tasks.find((x) => x.id === id);
      if (t) {
        setSubject(t.title);
        if (t.subjectId) setSubjectId(t.subjectId);
      }
    },
    // A deleted subject reads as untagged
    subjectId: subjectId && data.subjects.some((x) => x.id === subjectId) ? subjectId : null,
    setSubjectId,
    setMuted: (m) => updateSettings({ muted: m }),
  };

  return <TimerContext.Provider value={api}>{children}</TimerContext.Provider>;
}

export function useTimer(): TimerApi {
  const t = useContext(TimerContext);
  if (!t) throw new Error('useTimer must be used inside <TimerProvider>');
  return t;
}
