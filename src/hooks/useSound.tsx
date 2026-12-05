import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useStore } from './useStore';
import { useTimer } from './useTimer';
import { SOUNDS, soundEngine, type SoundStatus } from '../lib/soundEngine';
import type { SoundId } from '../lib/types';

interface SoundApi {
  status: Record<SoundId, SoundStatus>;
  levels: Record<SoundId, { on: boolean; volume: number }>;
  master: number;
  fadeOnBreak: boolean;
  anyOn: boolean;
  /** true until the first click/key press lets the browser play audio */
  waiting: boolean;
  toggle(id: SoundId): void;
  setVolume(id: SoundId, v: number): void;
  setMaster(v: number): void;
  setFadeOnBreak(v: boolean): void;
  stopAll(): void;
}

const Ctx = createContext<SoundApi | null>(null);

const initialStatus = () => Object.fromEntries(SOUNDS.map((s) => [s.id, soundEngine.getStatus(s.id)])) as Record<SoundId, SoundStatus>;

/** Ambient sound mixer, mounted above the router so sound keeps playing across pages */
export function SoundProvider({ children }: { children: ReactNode }) {
  const { data, updateSettings } = useStore();
  const timer = useTimer();
  const sound = data.settings.sound;
  const [status, setStatus] = useState(initialStatus);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => soundEngine.subscribe((id, s) => setStatus((prev) => ({ ...prev, [id]: s }))), []);

  // Browsers block audio until the reader interacts with the page
  useEffect(() => {
    if (unlocked) return;
    const unlock = () => {
      setUnlocked(true);
      soundEngine.resume();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [unlocked]);

  // Keep the engine in step with the saved levels
  useEffect(() => {
    if (!unlocked) return;
    for (const s of SOUNDS) {
      const l = sound.levels[s.id];
      if (l.on) void soundEngine.play(s.id, l.volume);
      else soundEngine.stop(s.id);
    }
  }, [unlocked, sound.levels]);

  useEffect(() => soundEngine.setMaster(sound.master), [sound.master]);

  // A sound whose file is missing switches itself off, so it isn't retried on every visit
  useEffect(() => {
    const missing = SOUNDS.filter((s) => status[s.id] === 'unavailable' && sound.levels[s.id].on);
    if (missing.length === 0) return;
    const levels = { ...sound.levels };
    for (const s of missing) levels[s.id] = { ...levels[s.id], on: false };
    updateSettings({ sound: { ...sound, levels } });
  }, [status, sound, updateSettings]);

  // Optional: soften the mix during pomodoro breaks
  const onBreak = timer.mode === 'pomodoro' && timer.phase !== 'focus';
  useEffect(() => {
    soundEngine.duckTo(sound.fadeOnBreak && onBreak ? 0.25 : 1);
  }, [onBreak, sound.fadeOnBreak]);

  const write = useCallback((patch: Partial<typeof sound>) => updateSettings({ sound: { ...sound, ...patch } }), [sound, updateSettings]);

  const api = useMemo<SoundApi>(
    () => ({
      status,
      levels: sound.levels,
      master: sound.master,
      fadeOnBreak: sound.fadeOnBreak,
      anyOn: SOUNDS.some((s) => sound.levels[s.id].on),
      waiting: !unlocked && SOUNDS.some((s) => sound.levels[s.id].on),
      toggle: (id) => {
        // the click itself unlocks audio
        setUnlocked(true);
        soundEngine.resume();
        const l = sound.levels[id];
        write({ levels: { ...sound.levels, [id]: { ...l, on: !l.on } } });
      },
      setVolume: (id, v) => {
        soundEngine.setVolume(id, v);
        write({ levels: { ...sound.levels, [id]: { ...sound.levels[id], volume: v } } });
      },
      setMaster: (v) => write({ master: v }),
      setFadeOnBreak: (v) => write({ fadeOnBreak: v }),
      stopAll: () => {
        const levels = { ...sound.levels };
        for (const s of SOUNDS) levels[s.id] = { ...levels[s.id], on: false };
        write({ levels });
      },
    }),
    [status, sound, unlocked, write],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useSound() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSound must be used inside SoundProvider');
  return c;
}
