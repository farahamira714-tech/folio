import type { CSSProperties } from 'react';
import { useSound } from '../hooks/useSound';
import { SOUNDS } from '../lib/soundEngine';
import { cn } from '../lib/utils';

/** Thin ink slider; --fill paints the played part of the track */
export function Range({ value, onChange, label, disabled, className }: { value: number; onChange: (v: number) => void; label: string; disabled?: boolean; className?: string }) {
  return (
    <input
      type="range"
      min={0}
      max={1}
      step={0.01}
      value={value}
      disabled={disabled}
      aria-label={label}
      aria-valuetext={`${Math.round(value * 100)}%`}
      onChange={(e) => onChange(e.target.valueAsNumber)}
      className={cn('range', className)}
      style={{ '--fill': `${value * 100}%` } as CSSProperties}
    />
  );
}

/** Six layered sounds with their own volume, a master and "Stop all" */
export function Soundscape({ compact = false }: { compact?: boolean }) {
  const s = useSound();
  return (
    <div>
      <ul className={cn('border-t border-navy', compact && 'border-hair')}>
        {SOUNDS.map((def) => {
          const level = s.levels[def.id];
          const st = s.status[def.id];
          const unavailable = st === 'unavailable';
          return (
            <li key={def.id} className={cn('grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 border-b border-hair py-3 sm:grid-cols-[150px_1fr_auto]', compact && 'py-2.5')}>
              <button
                type="button"
                aria-pressed={level.on}
                disabled={unavailable}
                onClick={() => s.toggle(def.id)}
                className="group flex items-center gap-3 text-left disabled:cursor-not-allowed"
              >
                <span
                  aria-hidden
                  className={cn(
                    'grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors duration-200',
                    level.on ? 'border-terra' : 'border-navy/45 group-hover:border-navy',
                  )}
                >
                  <span className={cn('h-2 w-2 rounded-full bg-terra transition-transform duration-200', level.on ? 'scale-100' : 'scale-0', st === 'loading' && 'animate-pulse')} />
                </span>
                <span className={cn('font-serif leading-none', compact ? 'text-[18px]' : 'text-[21px]', unavailable && 'text-navy/50')}>{def.label}</span>
              </button>
              <Range
                value={level.volume}
                onChange={(v) => s.setVolume(def.id, v)}
                label={`${def.label} volume`}
                disabled={unavailable}
                className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto"
              />
              <span className={cn('label text-right text-[9px]', unavailable ? 'text-navy/70' : level.on ? 'text-terra' : 'text-navy/70')}>
                {unavailable ? 'Unavailable' : st === 'loading' ? 'Loading' : st === 'playing' ? 'On' : level.on ? 'Paused' : 'Off'}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 grid grid-cols-[auto_1fr_auto] items-center gap-5">
        <span className="label">Master</span>
        <Range value={s.master} onChange={s.setMaster} label="Master volume" />
        <button type="button" onClick={s.stopAll} disabled={!s.anyOn} className="btn-ghost disabled:opacity-40">
          Stop all
        </button>
      </div>

      {!compact && (
        <label className="mt-5 flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={s.fadeOnBreak} onChange={(e) => s.setFadeOnBreak(e.target.checked)} className="h-4 w-4 accent-navy" />
          <span className="text-[13px]">Soften the sound during pomodoro breaks</span>
        </label>
      )}
      {s.waiting && <p className="mt-3 text-[12px] text-navy/70">Your mix is ready — click anywhere to let the browser play it.</p>}
      {SOUNDS.some((d) => s.status[d.id] === 'unavailable') && !compact && (
        <p className="mt-3 text-[12px] text-navy/70">
          Sounds marked unavailable have no file yet. Add them as <span className="num">/public/sounds/&lt;name&gt;.mp3</span> (rain, cafe, library, fireplace, forest).
        </p>
      )}
    </div>
  );
}
