import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, RotateCcw, Share2, Volume2, VolumeX, X } from 'lucide-react';
import { SITE_HOST, YEAR_SHARE_TEXT } from '../config';
import { shareImage } from '../lib/share';
import { useStore } from '../hooks/useStore';
import type { YearStats } from '../lib/types';
import { computeYearStats, dayLabel, enoughPages, hourLabel, monthLabel, timeComparison } from '../lib/yearIssue';
import { formatDuration, splitDuration } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { dataUrlToBlob, saveFile } from '../lib/saveFile';

/* ---------------------------------------------------------------- */
/* Opening                                                           */
/* ---------------------------------------------------------------- */
interface OpenDetail {
  year: number;
  /** a saved issue to replay; otherwise computed live */
  stats?: YearStats;
  /** save the issue when it opens (the in-season issue, not a preview) */
  save?: boolean;
}
const OPEN = 'folio:year-issue';
export const openYearIssue = (detail: OpenDetail) => window.dispatchEvent(new CustomEvent<OpenDetail>(OPEN, { detail }));

export function YearIssueHost() {
  const [open, setOpen] = useState<OpenDetail | null>(null);
  useEffect(() => {
    const on = (e: Event) => setOpen((e as CustomEvent<OpenDetail>).detail);
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);
  if (!open) return null;
  return <YearStory detail={open} onClose={() => setOpen(null)} />;
}

/* ---------------------------------------------------------------- */
/* Look                                                              */
/* ---------------------------------------------------------------- */
const INK = '#16120F';
const CREAM = '#F5F1E8';
const THEMES = {
  tomato: { bg: '#E4583E', fg: INK },
  cobalt: { bg: '#2B47B5', fg: CREAM },
  sunflower: { bg: '#F2C230', fg: INK },
  mint: { bg: '#A8DCC0', fg: INK },
  pink: { bg: '#EC6AA6', fg: INK },
  green: { bg: '#1E5641', fg: CREAM },
};
type Theme = keyof typeof THEMES;

const DURATION = 6000;

interface Slide {
  id: string;
  theme: Theme;
  label: string;
  body: ReactNode;
  /** the last slide waits for the reader */
  hold?: boolean;
}

/* little motion helpers */
const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 28 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] as const },
});
const Big = ({ children, delay = 0.15, className }: { children: ReactNode; delay?: number; className?: string }) => (
  <motion.p {...rise(delay)} className={cn('font-serif leading-[0.82] tracking-[-0.03em]', className)}>
    {children}
  </motion.p>
);
const Line = ({ children, delay = 0.45, className }: { children: ReactNode; delay?: number; className?: string }) => (
  <motion.p {...rise(delay)} className={cn('font-serif italic leading-snug', className)}>
    {children}
  </motion.p>
);

/* ---------------------------------------------------------------- */
/* Story                                                             */
/* ---------------------------------------------------------------- */
function YearStory({ detail, onClose }: { detail: OpenDetail; onClose: () => void }) {
  const { data, saveYearIssue } = useStore();
  const stats = useMemo(() => detail.stats ?? computeYearStats(data, detail.year), [detail, data]);
  const ok = enoughPages(stats);
  const saved = useRef(false);

  useEffect(() => {
    if (detail.save && ok && !saved.current) {
      saved.current = true;
      saveYearIssue({ year: detail.year, savedAt: new Date().toISOString(), stats });
    }
  }, [detail, ok, stats, saveYearIssue]);

  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [held, setHeld] = useState(false);
  const [sound, setSound] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);

  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const slides = useMemo(() => buildSlides(stats, width), [stats, width]);
  const slide = slides[Math.min(index, slides.length - 1)];
  const last = slides.length - 1;

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(last, to));
      if (next === index) return;
      setIndex(next);
      setProgress(0);
      if (sound) blip(next > index);
    },
    [index, last, sound],
  );

  // auto-advance with a progress bar; holding the frame pauses it
  useEffect(() => {
    if (!ok || held || slide.hold) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = now - prev;
      prev = now;
      setProgress((p) => {
        const n = p + dt / DURATION;
        if (n >= 1) {
          window.setTimeout(() => go(index + 1), 0);
          return 1;
        }
        return n;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ok, held, slide, index, go]);

  // keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' || (e.key === ' ' && !(e.target instanceof HTMLButtonElement))) {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(index - 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [go, index, onClose]);

  // focus + page scroll lock
  const returnFocus = useRef<Element | null>(document.activeElement);
  useEffect(() => {
    frameRef.current?.focus();
    document.body.style.overflow = 'hidden';
    const back = returnFocus.current as HTMLElement | null;
    return () => {
      document.body.style.overflow = '';
      back?.focus?.();
    };
  }, []);

  // tap left/right, swipe, press-and-hold to pause
  const press = useRef<{ x: number; t: number; timer: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    const timer = window.setTimeout(() => setHeld(true), 200);
    press.current = { x: e.clientX, t: Date.now(), timer };
  };
  const onUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    window.clearTimeout(p.timer);
    if (held) return setHeld(false);
    const dx = e.clientX - p.x;
    if (Math.abs(dx) > 50) return go(index + (dx < 0 ? 1 : -1));
    const r = frameRef.current!.getBoundingClientRect();
    go(e.clientX - r.left < r.width / 3 ? index - 1 : index + 1);
  };

  const theme = ok ? THEMES[slide.theme] : { bg: CREAM, fg: '#1B2A4A' };

  return (
    <div className="fixed inset-0 z-[66] flex animate-fade items-center justify-center bg-[#0B0F1A]/90" role="dialog" aria-modal="true" aria-label={`The Year Issue ${stats.year}`}>
      <div
        ref={frameRef}
        tabIndex={-1}
        onPointerDown={ok ? onDown : undefined}
        onPointerUp={ok ? onUp : undefined}
        onPointerCancel={() => setHeld(false)}
        className="relative h-[100dvh] w-screen select-none overflow-hidden outline-none transition-colors duration-500 sm:aspect-[9/16] sm:h-[min(94vh,calc(100vw*16/9))] sm:w-auto sm:shadow-lift"
        style={{ background: theme.bg, color: theme.fg } as CSSProperties}
      >
        {/* progress bars */}
        {ok && (
          <div className="absolute inset-x-3 top-3 z-10 flex gap-1" aria-hidden>
            {slides.map((s, i) => (
              <span key={s.id} className="h-[2px] flex-1 overflow-hidden rounded-full" style={{ background: `${theme.fg}33` }}>
                <span
                  className="block h-full rounded-full"
                  style={{ background: theme.fg, width: `${i < index ? 100 : i === index ? (slide.hold ? 100 : progress * 100) : 0}%` }}
                />
              </span>
            ))}
          </div>
        )}

        {/* top bar */}
        <div className="absolute inset-x-3 top-6 z-10 flex items-center justify-between">
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] opacity-80">{ok ? slide.label : 'The Year Issue'}</span>
          <span className="flex items-center gap-1">
            {ok && (
              <button type="button" onClick={() => setSound((s) => !s)} aria-pressed={sound} aria-label={sound ? 'Sound off' : 'Sound on'} className="p-2 opacity-80 hover:opacity-100">
                {sound ? <Volume2 {...icon} size={16} /> : <VolumeX {...icon} size={16} />}
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Close the Year Issue" className="p-2 opacity-80 hover:opacity-100">
              <X {...icon} size={18} />
            </button>
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={ok ? slide.id : 'empty'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 flex flex-col px-7 pb-10 pt-20"
            aria-live="polite"
          >
            {ok ? slide.body : <NotEnough onClose={onClose} />}
          </motion.div>
        </AnimatePresence>

        {ok && slide.id === 'share' && <ShareActions stats={stats} onReplay={() => go(0)} fg={theme.fg} />}
        {held && <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-[0.22em] opacity-70">Paused</span>}
        <p className="sr-only">
          Slide {index + 1} of {slides.length}. Use the arrow keys to turn the page, Escape to close.
        </p>
      </div>
    </div>
  );
}

function NotEnough({ onClose }: { onClose: () => void }) {
  return (
    <div className="my-auto">
      <p className="font-serif text-[44px] leading-[0.95]">
        Not enough pages <em>yet</em>.
      </p>
      <p className="mt-5 font-serif text-[20px] italic leading-snug opacity-80">Come back after a few study sessions.</p>
      <button type="button" onClick={onClose} className="mt-10 border border-current px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em]">
        Back to my pages
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Slides                                                            */
/* ---------------------------------------------------------------- */
function buildSlides(s: YearStats, width: number): Slide[] {
  const { h, m } = splitDuration(s.seconds);
  const out: (Slide | false | null)[] = [
    {
      id: 'cover',
      theme: 'tomato',
      label: 'Folio — The Year Issue',
      body: (
        <div className="flex h-full flex-col">
          <Big className="mt-auto text-[min(46vw,190px)] sm:text-[clamp(120px,34vh,220px)]">{s.year}</Big>
          <Line className="mt-4 text-[26px]">Starring {s.name || 'you'}.</Line>
          <motion.p {...rise(0.9)} className="mt-10 text-[10px] uppercase tracking-[0.22em] opacity-75">
            Tap to turn the page
          </motion.p>
        </div>
      ),
    },
    {
      id: 'time',
      theme: 'cobalt',
      label: 'Time at the desk',
      body: (
        <div className="my-auto">
          <Big className="text-[clamp(110px,30vh,190px)]">
            {h}
            <span className="text-[0.4em] italic">h</span>
          </Big>
          <Big delay={0.3} className="text-[56px]">
            {m} <span className="text-[0.5em] italic">min</span>
          </Big>
          <Line className="mt-8 text-[24px]">{timeComparison(s.seconds)}</Line>
        </div>
      ),
    },
    {
      id: 'sessions',
      theme: 'sunflower',
      label: 'Sessions',
      body: (
        <div className="my-auto">
          <Big className="text-[clamp(120px,32vh,210px)]">{s.sessions}</Big>
          <Line delay={0.3} className="text-[28px]">times you sat down to study.</Line>
          <motion.div {...rise(0.7)} className="mt-12 border-t border-current pt-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] opacity-75">Longest sitting</p>
            <p className="mt-2 font-serif text-[40px] leading-none">{formatDuration(s.longestSession)}</p>
          </motion.div>
        </div>
      ),
    },
    s.topSubjects.length > 0 && {
      id: 'subject',
      theme: 'mint',
      label: 'Top subject',
      body: (
        <div className="my-auto">
          <Big className="text-[clamp(56px,13vh,96px)] italic">{s.topSubjects[0].name}</Big>
          <Line delay={0.3} className="mt-3 text-[22px]">
            {formatDuration(s.topSubjects[0].seconds)} of your year went here.
          </Line>
          <ul className="mt-12 space-y-5">
            {s.topSubjects.map((t, i) => (
              <li key={t.name}>
                <div className="flex items-baseline justify-between text-[14px]">
                  <span className="font-serif text-[20px]">
                    <span className="mr-2 text-[11px] opacity-70">{String(i + 1).padStart(2, '0')}</span>
                    {t.name}
                  </span>
                  <span className="font-mono text-[12px]">{formatDuration(t.seconds)}</span>
                </div>
                <div className="mt-1.5 h-[3px]" style={{ background: 'currentColor', opacity: 0.15 }} />
                <motion.div
                  className="-mt-[3px] h-[3px] origin-left"
                  style={{ background: 'currentColor', width: `${(t.seconds / s.topSubjects[0].seconds) * 100}%` }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.9, delay: 0.6 + i * 0.15, ease: [0.2, 0.7, 0.2, 1] }}
                />
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    s.peakHour !== null && {
      id: 'peak',
      theme: 'pink',
      label: 'Your hour',
      body: (
        <div className="my-auto">
          <Line delay={0.05} className="text-[24px]">You did your best work around</Line>
          <Big className="mt-3 font-mono text-[clamp(84px,20vh,140px)] font-light tracking-[-0.06em]">{hourLabel(s.peakHour!)}</Big>
          {s.peakDay !== null && (
            <motion.div {...rise(0.7)} className="mt-12 border-t border-current pt-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] opacity-75">Favourite day</p>
              <p className="mt-2 font-serif text-[44px] italic leading-none">{dayLabel(s.peakDay)}s</p>
            </motion.div>
          )}
        </div>
      ),
    },
    s.personality && {
      id: 'personality',
      theme: 'green',
      label: 'Your study self',
      body: (
        <div className="my-auto">
          <Line delay={0.05} className="text-[22px] opacity-85">This year, you were…</Line>
          <Big className="mt-4 text-[clamp(60px,14vh,104px)] italic">{s.personality.title}</Big>
          <Line delay={0.6} className="mt-8 text-[22px]">{s.personality.blurb}</Line>
        </div>
      ),
    },
    s.longestStreak && {
      id: 'habits',
      theme: 'tomato',
      label: 'Habits',
      body: (
        <div className="my-auto">
          <Big className="text-[clamp(120px,32vh,210px)]">{s.longestStreak.days}</Big>
          <Line delay={0.3} className="text-[28px]">days in a row of {s.longestStreak.name.toLowerCase()}.</Line>
          <motion.p {...rise(0.7)} className="mt-12 border-t border-current pt-4 font-serif text-[22px]">
            {s.checkins} check-ins across the year. Small things, kept.
          </motion.p>
        </div>
      ),
    },
    s.tasksDone > 0 && {
      id: 'tasks',
      theme: 'cobalt',
      label: 'Tasks',
      body: (
        <div className="my-auto">
          <Big className="text-[clamp(120px,32vh,210px)]">{s.tasksDone}</Big>
          <Line delay={0.3} className="text-[28px]">tasks crossed out.</Line>
          {s.busiestTaskMonth !== null && (
            <motion.div {...rise(0.7)} className="mt-12 border-t border-current pt-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] opacity-75">Busiest month</p>
              <p className="mt-2 font-serif text-[44px] italic leading-none">{monthLabel(s.busiestTaskMonth)}</p>
            </motion.div>
          )}
        </div>
      ),
    },
    s.exams > 0 && {
      id: 'exams',
      theme: 'sunflower',
      label: 'Exams',
      body: (
        <div className="my-auto">
          <Big className="text-[clamp(120px,32vh,210px)]">{s.exams}</Big>
          <Line delay={0.3} className="text-[28px]">{s.exams === 1 ? 'exam on the calendar.' : 'exams on the calendar.'}</Line>
          <Line delay={0.7} className="mt-10 text-[22px]">You showed up for every date. That’s the hard part.</Line>
        </div>
      ),
    },
    s.bestMonth !== null && {
      id: 'months',
      theme: 'mint',
      label: 'Month by month',
      body: <MonthBars stats={s} />,
    },
    {
      id: 'closing',
      theme: 'green',
      label: 'Last page',
      body: (
        <div className="flex h-full flex-col">
          <Line delay={0.05} className="mt-auto text-[24px]">Thanks for reading{s.name ? `, ${s.name}` : ''}.</Line>
          <Big className="mt-4 text-[clamp(72px,17vh,124px)]">
            See you in <em>{s.year + 1}</em>.
          </Big>
        </div>
      ),
    },
    {
      id: 'share',
      theme: 'tomato',
      label: 'Keep a copy',
      hold: true,
      body: (
        <div className="flex h-full flex-col items-center justify-start pt-2">
          <motion.div {...rise(0.1)} className="shadow-lift">
            <ShareCard stats={s} unit={Math.min(0.5, (width - 56) / 1080) * 0.82} />
          </motion.div>
        </div>
      ),
    },
  ];
  return out.filter(Boolean) as Slide[];
}

function MonthBars({ stats: s }: { stats: YearStats }) {
  const max = Math.max(...s.monthSeconds, 1);
  return (
    <div className="my-auto">
      <Line delay={0.05} className="text-[22px]">Your strongest month was</Line>
      <Big className="mt-2 text-[clamp(60px,13vh,96px)] italic">{monthLabel(s.bestMonth!)}</Big>
      <div className="mt-12 flex h-40 items-end gap-[6px] border-b border-current" aria-hidden>
        {s.monthSeconds.map((v, i) => (
          <motion.span
            key={i}
            className="flex-1 origin-bottom"
            style={{ height: `${Math.max(2, (v / max) * 100)}%`, background: 'currentColor', opacity: i === s.bestMonth ? 1 : 0.35 }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.7, delay: 0.4 + i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
          />
        ))}
      </div>
      <div className="mt-2 flex gap-[6px] font-mono text-[9px] uppercase" aria-hidden>
        {s.monthSeconds.map((_, i) => (
          <span key={i} className="flex-1 text-center opacity-70">
            {monthLabel(i).slice(0, 1)}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Share card (drawn at 1080×1920 units; `unit` scales it)           */
/* ---------------------------------------------------------------- */
function ShareCard({ stats: s, unit, nodeRef }: { stats: YearStats; unit: number; nodeRef?: React.Ref<HTMLDivElement> }) {
  const credit = useStore().data.settings.shareCredit;
  const u = (n: number) => `${n * unit}px`;
  const { h } = splitDuration(s.seconds);
  const rows: [string, string][] = [
    ['Sessions', String(s.sessions)],
    ...(s.topSubjects[0] ? ([['Top subject', s.topSubjects[0].name]] as [string, string][]) : []),
    ...(s.longestStreak ? ([['Best streak', `${s.longestStreak.days} days`]] as [string, string][]) : []),
    ...(s.tasksDone ? ([['Tasks done', String(s.tasksDone)]] as [string, string][]) : []),
  ];
  return (
    <div
      ref={nodeRef}
      style={{ position: 'relative', width: u(1080), height: u(1920), background: THEMES.cobalt.bg, color: CREAM, padding: u(96), display: 'flex', flexDirection: 'column' }}
    >
      <p style={{ fontFamily: '"Inter Tight", sans-serif', fontSize: u(30), letterSpacing: '0.22em', textTransform: 'uppercase', fontWeight: 500 }}>
        Folio — The Year Issue
      </p>
      <p style={{ fontFamily: '"Instrument Serif", serif', fontSize: u(330), lineHeight: 0.82, letterSpacing: '-0.03em', marginTop: u(120) }}>{s.year}</p>
      <p style={{ fontFamily: '"Instrument Serif", serif', fontStyle: 'italic', fontSize: u(64), marginTop: u(28) }}>{s.name || 'A year of pages'}</p>
      <div style={{ marginTop: 'auto' }}>
        <p style={{ fontFamily: '"Instrument Serif", serif', fontSize: u(260), lineHeight: 0.82 }}>
          {h}
          <span style={{ fontStyle: 'italic', fontSize: u(110) }}>h</span>
        </p>
        <p style={{ fontFamily: '"Instrument Serif", serif', fontStyle: 'italic', fontSize: u(48), marginTop: u(16) }}>at the desk this year</p>
        {s.personality && (
          <p style={{ fontFamily: '"Instrument Serif", serif', fontSize: u(72), marginTop: u(64), lineHeight: 1 }}>{s.personality.title}</p>
        )}
        <div style={{ marginTop: u(64), borderTop: `${u(3)} solid ${CREAM}` }}>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: `${u(26)} 0`, borderBottom: `${u(1.5)} solid rgba(245,241,232,0.35)` }}>
              <span style={{ fontFamily: '"Inter Tight", sans-serif', fontSize: u(26), letterSpacing: '0.2em', textTransform: 'uppercase' }}>{k}</span>
              <span style={{ fontFamily: '"Instrument Serif", serif', fontSize: u(52) }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
      {/* a magazine-style credit, small and quiet; it can be switched off in Settings */}
      {credit && (
        <p
          style={{
            position: 'absolute',
            right: u(96),
            bottom: u(40),
            fontFamily: '"Inter Tight", sans-serif',
            fontSize: u(19),
            fontWeight: 500,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            opacity: 0.55,
          }}
        >
          Made with Folio · {SITE_HOST}
        </p>
      )}
    </div>
  );
}

function ShareActions({ stats, onReplay, fg }: { stats: YearStats; onReplay: () => void; fg: string }) {
  const exportRef = useRef<HTMLDivElement>(null);
  const credit = useStore().data.settings.shareCredit;
  const [busy, setBusy] = useState<'download' | 'share' | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const filename = `folio-year-issue-${stats.year}.png`;

  // The PNG is made ahead of time, so a tap on Share opens the share sheet straight away
  // (phones only allow it right after the tap).
  const image = useRef<Promise<Blob> | null>(null);
  const makeImage = useCallback(() => {
    image.current ??= (async () => {
      if (!exportRef.current) throw new Error('no card');
      const { toPng } = await import('html-to-image');
      const opts = { width: 1080, height: 1920, pixelRatio: 1, cacheBust: true };
      let url: string;
      try {
        url = await toPng(exportRef.current, opts);
      } catch {
        // fonts from another origin can block embedding: fall back to the system serif
        url = await toPng(exportRef.current, { ...opts, skipFonts: true });
      }
      return dataUrlToBlob(url);
    })();
    image.current.catch(() => (image.current = null));
    return image.current;
  }, []);
  useEffect(() => {
    image.current = null; // the credit setting changes the picture
    const t = window.setTimeout(() => void makeImage().catch(() => undefined), 600);
    return () => window.clearTimeout(t);
  }, [makeImage, credit]);

  const download = async () => {
    setBusy('download');
    setError('');
    setNote('');
    try {
      await saveFile(filename, await makeImage());
    } catch {
      setError('The image couldn’t be made in this browser.');
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    setBusy('share');
    setError('');
    setNote('');
    try {
      const outcome = await shareImage(await makeImage(), filename, YEAR_SHARE_TEXT);
      if (outcome === 'copied') setNote('Image saved · Link copied');
      else if (outcome === 'downloaded') setNote(`Image saved · Share it with ${SITE_HOST}`);
    } catch {
      setError('The image couldn’t be made in this browser.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="absolute inset-x-7 bottom-8 z-10 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={share}
          disabled={!!busy}
          className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
          style={{ background: fg, color: THEMES.tomato.bg }}
        >
          <Share2 {...icon} size={14} /> {busy === 'share' ? 'Preparing…' : 'Share'}
        </button>
        <button
          type="button"
          onClick={download}
          disabled={!!busy}
          className="inline-flex min-h-[44px] items-center gap-2 border border-current px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] transition-opacity hover:opacity-80 active:scale-[0.98] disabled:opacity-60"
        >
          <Download {...icon} size={14} /> {busy === 'download' ? 'Printing…' : 'Download image'}
        </button>
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex min-h-[44px] items-center gap-2 px-2 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] underline-offset-4 hover:underline"
        >
          <RotateCcw {...icon} size={14} /> Replay
        </button>
        <p aria-live="polite" className="basis-full text-center text-[12px] font-medium uppercase tracking-[0.18em]">
          {note}
        </p>
        {error && (
          <p role="alert" className="basis-full text-center text-[12px]">
            {error}
          </p>
        )}
      </div>
      {/* full-size copy for the PNG, kept off-screen */}
      <div aria-hidden style={{ position: 'fixed', left: -12000, top: 0, pointerEvents: 'none' }}>
        <ShareCard stats={stats} unit={1} nodeRef={exportRef} />
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Optional page-turn sound (off by default)                         */
/* ---------------------------------------------------------------- */
let audio: AudioContext | null = null;
function blip(forward: boolean) {
  try {
    audio ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'triangle';
    o.frequency.value = forward ? 660 : 520;
    const t = audio.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.3);
  } catch {
    /* audio unavailable */
  }
}
