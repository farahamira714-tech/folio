import type { SoundId } from './types';

export const SOUNDS: { id: SoundId; label: string; file: string | null }[] = [
  { id: 'rain', label: 'Rain', file: 'sounds/rain.mp3' },
  { id: 'cafe', label: 'Café', file: 'sounds/cafe.mp3' },
  { id: 'library', label: 'Library', file: 'sounds/library.mp3' },
  { id: 'fireplace', label: 'Fireplace', file: 'sounds/fireplace.mp3' },
  { id: 'forest', label: 'Forest', file: 'sounds/forest.mp3' },
  // generated with Web Audio, no file needed
  { id: 'brown', label: 'Brown noise', file: null },
];

export type SoundStatus = 'idle' | 'loading' | 'playing' | 'unavailable';

type Listener = (id: SoundId, status: SoundStatus) => void;

/**
 * Small Web Audio mixer. Each sound is a looping AudioBuffer (gapless, unlike <audio loop>)
 * through its own gain, into a master gain and a "duck" gain used to soften breaks.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private duck: GainNode | null = null;
  private buffers = new Map<SoundId, AudioBuffer | 'missing'>();
  private loading = new Map<SoundId, Promise<AudioBuffer | 'missing'>>();
  private voices = new Map<SoundId, { src: AudioBufferSourceNode; gain: GainNode }>();
  private status = new Map<SoundId, SoundStatus>();
  private listeners = new Set<Listener>();
  private masterLevel = 0.8;

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  getStatus(id: SoundId): SoundStatus {
    return this.status.get(id) ?? 'idle';
  }

  private set(id: SoundId, s: SoundStatus) {
    this.status.set(id, s);
    this.listeners.forEach((fn) => fn(id, s));
  }

  private ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.duck = this.ctx.createGain();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.masterLevel;
      this.master.connect(this.duck).connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Browsers start audio only after a click or key press; call this from one */
  resume() {
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  get unlocked() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  private brownNoise(ctx: AudioContext) {
    const seconds = 12;
    const n = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let last = 0;
      for (let i = 0; i < n; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3.5;
      }
      // remove the drift so the end meets the start: no click at the loop point
      const drift = d[n - 1] - d[0];
      for (let i = 0; i < n; i++) d[i] -= (drift * i) / (n - 1);
    }
    return buf;
  }

  private load(id: SoundId): Promise<AudioBuffer | 'missing'> {
    const cached = this.buffers.get(id);
    if (cached) return Promise.resolve(cached);
    const pending = this.loading.get(id);
    if (pending) return pending;
    const ctx = this.ensure();
    const def = SOUNDS.find((s) => s.id === id)!;
    const p = (async () => {
      if (!def.file) return this.brownNoise(ctx);
      try {
        const res = await fetch(def.file);
        if (!res.ok) return 'missing' as const;
        const type = res.headers.get('content-type') ?? '';
        if (type.includes('text/html')) return 'missing' as const;
        return await ctx.decodeAudioData(await res.arrayBuffer());
      } catch {
        return 'missing' as const;
      }
    })().then((b) => {
      this.buffers.set(id, b);
      this.loading.delete(id);
      return b;
    });
    this.loading.set(id, p);
    return p;
  }

  async play(id: SoundId, volume: number) {
    if (this.voices.has(id)) return this.setVolume(id, volume);
    const ctx = this.ensure();
    this.resume();
    this.set(id, 'loading');
    const buf = await this.load(id);
    if (buf === 'missing') return this.set(id, 'unavailable');
    // stopped while loading?
    if (this.getStatus(id) !== 'loading') return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.2);
    src.connect(gain).connect(this.master!);
    // start at a random point so mixes never sound identical
    src.start(0, Math.random() * buf.duration);
    this.voices.set(id, { src, gain });
    this.set(id, 'playing');
  }

  stop(id: SoundId) {
    const v = this.voices.get(id);
    if (this.getStatus(id) === 'loading') this.set(id, 'idle');
    if (!v || !this.ctx) return;
    const t = this.ctx.currentTime;
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setValueAtTime(v.gain.gain.value, t);
    v.gain.gain.linearRampToValueAtTime(0, t + 0.6);
    v.src.stop(t + 0.65);
    this.voices.delete(id);
    this.set(id, 'idle');
  }

  setVolume(id: SoundId, volume: number) {
    const v = this.voices.get(id);
    if (!v || !this.ctx) return;
    v.gain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
  }

  setMaster(level: number) {
    this.masterLevel = level;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(level, this.ctx.currentTime, 0.05);
  }

  /** Soften (break) or restore (focus) the whole mix over a few seconds */
  duckTo(level: number, seconds = 3) {
    if (!this.duck || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(this.duck.gain.value, t);
    this.duck.gain.linearRampToValueAtTime(level, t + seconds);
  }

  isUnavailable(id: SoundId) {
    return this.buffers.get(id) === 'missing';
  }
}

export const soundEngine = new SoundEngine();
