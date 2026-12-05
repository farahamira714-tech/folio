import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, SkipForward, Waves, X } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { PHASE_LABEL, formatClock, useTimer } from '../hooks/useTimer';
import { useSound } from '../hooks/useSound';
import { useMusic } from '../hooks/useMusic';
import { QUOTES, pick } from '../lib/motivation';
import { findSubject } from '../lib/subjects';
import { todayKey } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { Soundscape } from './Soundscape';
import { VerticalText } from './ui';

const OPEN_EVENT = 'folio:focus';
export const openFocus = () => window.dispatchEvent(new Event(OPEN_EVENT));

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/** Mounted once in App. Opens with the F key or openFocus(); Esc closes. */
export function FocusMode({ extraControls }: { extraControls?: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (open || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (e.key.toLowerCase() !== 'f' || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;
  return <FocusOverlay onClose={() => setOpen(false)} extraControls={extraControls} />;
}

function FocusOverlay({ onClose, extraControls }: { onClose: () => void; extraControls?: React.ReactNode }) {
  const t = useTimer();
  const sound = useSound();
  const music = useMusic();
  const setInFocus = music.setInFocus;
  useEffect(() => {
    setInFocus(true);
    return () => setInFocus(false);
  }, [setInFocus]);
  const { data } = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<Element | null>(document.activeElement);
  const [idle, setIdle] = useState(false);
  const [panel, setPanel] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [quote] = useState(() => pick(QUOTES, Date.now()));
  const [quoteOn, setQuoteOn] = useState(false);
  const idleTimer = useRef<number>();

  const session = data.focus.filter((f) => f.date === todayKey()).length + 1;
  const subject = findSubject(data.subjects, t.subjectId);
  const line = t.subject || subject?.name || '';
  const isPomo = t.mode === 'pomodoro';
  const canFull = typeof document.documentElement.requestFullscreen === 'function' && !window.matchMedia('(pointer: coarse)').matches;

  const close = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    onClose();
  }, [onClose]);

  // Enter fullscreen where it makes sense (not on phones: the overlay alone is the fallback)
  useEffect(() => {
    if (canFull) void document.documentElement.requestFullscreen?.().catch(() => {});
    const onFs = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    const back = returnFocus.current as HTMLElement | null;
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.body.style.overflow = '';
      back?.focus?.();
    };
  }, [canFull]);

  // One quote fades in at the start, then leaves
  useEffect(() => {
    const a = window.setTimeout(() => setQuoteOn(true), 600);
    const b = window.setTimeout(() => setQuoteOn(false), 8000);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);

  // Controls and cursor fade after 3 seconds without movement
  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), 3000);
  }, []);
  useEffect(() => {
    wake();
    return () => window.clearTimeout(idleTimer.current);
  }, [wake]);

  // Keys: Esc exits (or closes the sound panel), Space toggles the timer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      wake();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (panel) setPanel(false);
        else close();
      } else if (e.code === 'Space' && !isTyping(e.target) && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        t.toggle();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [close, panel, t, wake]);

  const hide = idle && !panel;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Focus mode"
      tabIndex={-1}
      onMouseMove={wake}
      onPointerDown={wake}
      className={cn('fixed inset-0 z-[65] animate-fade overflow-hidden bg-cream text-navy outline-none', hide && 'cursor-none')}
    >
      {/* vertical label on the right edge */}
      <div aria-hidden className="absolute bottom-0 right-0 top-0 flex w-12 items-center justify-center border-l border-hair md:w-16">
        <VerticalText className="label">
          Focus — Session {session}
        </VerticalText>
      </div>

      {/* off-axis composition: the timer sits low and left, the subject above it */}
      <div className="absolute bottom-[14%] left-[6vw] right-16 md:bottom-[16%] md:left-[9vw]">
        {isPomo && (
          <p className="label mb-4">
            {PHASE_LABEL[t.phase]} · Round <span className="num">{t.round}</span> of <span className="num">{t.rounds}</span>
          </p>
        )}
        {line && <p className="mb-2 max-w-[22ch] font-serif text-[clamp(28px,4.5vw,56px)] italic leading-[1.05]">{line}</p>}
        <p
          role="timer"
          aria-label={`${isPomo ? 'Remaining' : 'Elapsed'}: ${formatClock(t.display, !isPomo)}`}
          className={cn(
            'num -ml-[0.04em] font-light leading-[0.8] tracking-[-0.07em] transition-colors duration-300',
            'text-[clamp(96px,22vw,340px)]',
            isPomo && t.phase !== 'focus' && 'text-sage',
          )}
        >
          {formatClock(t.display, !isPomo)}
        </p>
      </div>

      {/* the opening quote */}
      <p
        aria-live="polite"
        className={cn(
          'absolute left-[6vw] top-[14%] max-w-[30ch] font-serif text-[clamp(20px,2.4vw,30px)] italic leading-snug text-navy/70 transition-opacity duration-[1500ms] md:left-[9vw]',
          quoteOn ? 'opacity-100' : 'opacity-0',
        )}
      >
        {quote}
      </p>

      {/* controls: fade after 3s idle */}
      <div
        className={cn(
          'absolute right-16 top-5 flex items-center gap-1 transition-opacity duration-500 md:right-24 md:top-8',
          hide ? 'pointer-events-none opacity-0' : 'opacity-100',
        )}
      >
        <button type="button" onClick={t.toggle} className="btn-ghost p-2" aria-label={t.running ? 'Pause' : 'Start'}>
          {t.running ? <Pause {...icon} size={16} /> : <Play {...icon} size={16} />}
          <span className="hidden sm:inline">{t.running ? 'Pause' : 'Start'}</span>
        </button>
        <button type="button" onClick={t.reset} className="btn-ghost p-2" aria-label="Reset timer">
          <RotateCcw {...icon} size={15} />
        </button>
        {isPomo && (
          <button type="button" onClick={t.skip} className="btn-ghost p-2" aria-label="Skip to next phase">
            <SkipForward {...icon} size={15} />
          </button>
        )}
        <span aria-hidden className="mx-2 h-4 w-px bg-navy/20" />
        <button
          type="button"
          onClick={() => setPanel((p) => !p)}
          aria-pressed={panel}
          aria-label="Soundscape"
          className={cn('btn-ghost p-2', sound.anyOn && 'text-terra')}
        >
          <Waves {...icon} size={15} />
          <span className="hidden sm:inline">Sound</span>
        </button>
        {extraControls}
        {canFull && (
          <button
            type="button"
            onClick={() => (isFull ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}
            className="btn-ghost p-2"
            aria-label={isFull ? 'Leave fullscreen' : 'Fullscreen'}
          >
            {isFull ? <Minimize2 {...icon} size={15} /> : <Maximize2 {...icon} size={15} />}
          </button>
        )}
        <button type="button" onClick={close} className="btn-ghost p-2" aria-label="Exit focus mode (Esc)">
          <X {...icon} size={16} />
          <span className="hidden sm:inline">Esc</span>
        </button>
      </div>

      {panel && (
        <div className="absolute right-16 top-16 w-[min(380px,calc(100vw-5rem))] animate-fade border border-hair bg-paper p-5 shadow-lift md:right-24 md:top-20">
          <p className="label mb-3">Soundscape</p>
          <Soundscape compact />
        </div>
      )}
    </div>
  );
}
