import { useRef, type KeyboardEvent } from 'react';
import { PALETTE, edgeVar, type ColorName } from '../lib/palette';
import { cn } from '../lib/utils';

type Option = { id: ColorName | null; label: string };

/**
 * Twelve round swatches (+ an optional "none"), as a radio group.
 * Arrow keys move between swatches; the selected one carries a thin ink ring.
 */
export function ColorSwatches({
  value,
  onChange,
  label,
  allowNone = true,
  size = 18,
  className,
}: {
  value: ColorName | null;
  onChange: (c: ColorName | null) => void;
  label: string;
  allowNone?: boolean;
  size?: number;
  className?: string;
}) {
  const options: Option[] = [...(allowNone ? [{ id: null, label: 'No colour' }] : []), ...PALETTE.map((p) => ({ id: p.id, label: p.label }))];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = Math.max(0, options.findIndex((o) => o.id === value));

  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    let next = i + step;
    if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = options.length - 1;
    else if (!step) return;
    e.preventDefault();
    next = (next + options.length) % options.length;
    onChange(options[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap items-center gap-1', className)}>
      {options.map((o, i) => {
        const selected = i === current && (value !== null || o.id === null);
        return (
          <button
            key={o.id ?? 'none'}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o.label}
            tabIndex={i === current ? 0 : -1}
            onClick={() => onChange(o.id)}
            onKeyDown={(e) => onKey(e, i)}
            className="group relative grid place-items-center rounded-full p-[3px]"
          >
            <span
              aria-hidden
              className={cn(
                'block rounded-full transition-[box-shadow,transform] duration-150',
                selected ? 'shadow-[0_0_0_1.5px_rgb(var(--surface)),0_0_0_2.5px_rgb(var(--ink))]' : 'group-hover:scale-110',
                o.id === null && 'relative overflow-hidden border border-navy/45',
              )}
              style={{ width: size, height: size, background: o.id ? edgeVar(o.id) : 'transparent' }}
            >
              {o.id === null && <span className="absolute left-1/2 top-[-2px] h-[calc(100%+4px)] w-px -translate-x-1/2 rotate-45 bg-navy/55" />}
            </span>
            {/* name on hover/focus */}
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 -translate-x-1/2 whitespace-nowrap bg-navy px-1.5 py-1 text-[9px] font-medium uppercase leading-none tracking-[0.18em] text-cream opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
