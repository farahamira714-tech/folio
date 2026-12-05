import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Pencil, X } from 'lucide-react';
import { cn, icon } from '../lib/utils';
import type { Category, Priority } from '../lib/types';

/* ---------------------------------------------------------------- */
/* Vertical text — reads bottom-to-top along an edge                 */
/* ---------------------------------------------------------------- */
export function VerticalText({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('vertical inline-block', className)}>{children}</span>;
}

/* ---------------------------------------------------------------- */
/* Kicker — "01 / TODAY" with a short terracotta rule               */
/* ---------------------------------------------------------------- */
export function Kicker({ index, children, className }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <p className={cn('label flex items-center gap-3', className)}>
      <span aria-hidden className="inline-block h-px w-6 bg-terra" />
      {index && <span className="num tracking-[0.12em] text-navy">{index}</span>}
      {index && <span aria-hidden>/</span>}
      <span>{children}</span>
    </p>
  );
}

/* ---------------------------------------------------------------- */
/* Section — top rule, vertical label in the left gutter            */
/* ---------------------------------------------------------------- */
interface SectionProps {
  index: string;
  label: string;
  vertical: string;
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  headingLevel?: 'h1' | 'h2';
}

export function Section({ index, label, vertical, title, aside, children, className, headingLevel = 'h2' }: SectionProps) {
  const id = useId();
  const H = headingLevel;
  return (
    <section aria-labelledby={id} className={cn('relative border-t border-navy pb-20 pt-8 md:pb-28 md:pl-16 md:pt-10', className)}>
      <div aria-hidden className="absolute bottom-10 left-0 top-10 hidden w-10 justify-center border-r border-hair md:flex">
        <VerticalText className="label sticky top-24 self-start text-navy/70">{vertical}</VerticalText>
      </div>
      <header className="mb-10 grid grid-cols-12 items-end gap-x-6 md:mb-16">
        <div className="col-span-12 lg:col-span-8">
          <Kicker index={index} className="mb-5">{label}</Kicker>
          <H id={id} className="display text-[clamp(48px,7vw,104px)]">
            {title}
          </H>
        </div>
        {aside && <div className="col-span-12 mt-6 lg:col-span-4 lg:mt-0 lg:text-right">{aside}</div>}
      </header>
      {children}
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Page header for each full page                                    */
/* ---------------------------------------------------------------- */
export function PageHeader({
  index,
  label,
  title,
  intro,
  vertical,
  children,
}: {
  index: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  vertical: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative grid grid-cols-12 gap-x-6 pb-14 pt-12 md:pb-20 md:pt-20">
      <div aria-hidden className="absolute right-0 top-14 hidden lg:block">
        <VerticalText className="label text-navy/70">{vertical}</VerticalText>
      </div>
      <div className="col-span-12 lg:col-span-9 lg:col-start-2">
        <Kicker index={index} className="mb-6">{label}</Kicker>
        <h1 className="display text-[clamp(64px,11vw,148px)]">{title}</h1>
      </div>
      {intro && (
        <p className="col-span-12 mt-8 max-w-md text-[15px] leading-relaxed text-navy/70 md:col-span-5 md:col-start-7 lg:col-start-8 lg:mt-12">
          {intro}
        </p>
      )}
      {children}
    </header>
  );
}

/* ---------------------------------------------------------------- */
/* Checkbox — thin square, real button with role=checkbox           */
/* ---------------------------------------------------------------- */
export function Checkbox({
  checked,
  onChange,
  label,
  accent = false,
  size = 'md',
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  accent?: boolean;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}) {
  const s = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex shrink-0 items-center justify-center border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-30',
        s,
        checked
          ? accent
            ? 'border-terra bg-terra text-cream'
            : 'border-navy bg-navy text-cream'
          : 'border-navy/45 bg-transparent hover:border-navy',
        className,
      )}
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className={cn('h-[70%] w-[70%] transition-all duration-200', checked ? 'scale-100 opacity-100' : 'scale-75 opacity-0')}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      >
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    </button>
  );
}

/* ---------------------------------------------------------------- */
/* Strike-through text                                               */
/* ---------------------------------------------------------------- */
export function Strike({ done, children, className }: { done: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={cn('strike', className)} data-done={done}>
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Segmented control (radio group)                                   */
/* ---------------------------------------------------------------- */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const j = (i + dir + options.length) % options.length;
    onChange(options[j].value);
    refs.current[j]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap items-center gap-x-1 gap-y-2', className)}>
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative px-2 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-200',
              active ? 'text-navy' : 'text-navy/70 hover:text-navy',
            )}
          >
            {o.label}
            <span
              aria-hidden
              className={cn(
                'absolute inset-x-2 -bottom-px h-px origin-left bg-terra transition-transform duration-200',
                active ? 'scale-x-100' : 'scale-x-0',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Modal — native <dialog> for focus trapping and Esc                */
/* ---------------------------------------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  kicker,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  kicker?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(600px,calc(100vw-32px))] overflow-y-auto border border-hair bg-paper p-0 text-navy shadow-soft backdrop:bg-navy/25 open:animate-rise"
    >
      {open && (
        <div className="p-6 md:p-10">
          <div className="mb-8 flex items-start justify-between gap-6 border-b border-navy pb-5">
            <div>
              {kicker && <p className="label mb-3">{kicker}</p>}
              <h2 id={titleId} className="display text-[44px] md:text-[56px]">
                {title}
              </h2>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 p-2 text-navy/70 transition-colors hover:text-navy">
              <X {...icon} size={20} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/* ---------------------------------------------------------------- */
/* Field wrapper                                                     */
/* ---------------------------------------------------------------- */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="label mb-1 block">{label}</span>
      {children}
    </label>
  );
}

/* ---------------------------------------------------------------- */
/* Inline editable text                                              */
/* ---------------------------------------------------------------- */
export function EditableText({
  value,
  onSave,
  label,
  placeholder,
  className,
  inputClassName,
  showIcon = true,
  suffix,
}: {
  value: string;
  onSave: (v: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  showIcon?: boolean;
  /** decoration shown right after the text (kept on the same line), e.g. a full stop */
  suffix?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const commit = () => {
    const v = draft.trim();
    if (v !== value) onSave(v);
    setEditing(false);
  };
  if (editing)
    return (
      <input
        autoFocus
        aria-label={label}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        className={cn('field', inputClassName)}
      />
    );
  return (
    <button
      type="button"
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      aria-label={`${label}: ${value || 'empty'}. Edit`}
      className={cn('group text-left', className)}
    >
      {value || <span className="text-navy/55">{placeholder}</span>}
      {suffix}
      {showIcon && (
        <Pencil
          {...icon}
          size={14}
          className="ml-2 inline-block -translate-y-1 align-baseline text-navy/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
        />
      )}
    </button>
  );
}

/* ---------------------------------------------------------------- */
/* Progress line — thin terracotta                                   */
/* ---------------------------------------------------------------- */
export function ProgressLine({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn('relative h-px w-full bg-navy/15', className)}
    >
      <div className="absolute left-0 top-[-0.5px] h-[2px] bg-terra transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Empty state — editorial voice                                     */
/* ---------------------------------------------------------------- */
export function Empty({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('font-serif text-[24px] italic leading-snug text-navy/70 md:text-[28px]', className)}>{children}</p>;
}

/* ---------------------------------------------------------------- */
/* Category tag                                                      */
/* ---------------------------------------------------------------- */
const TAG_DOT: Record<Category, string> = {
  work: 'bg-navy',
  study: 'bg-sage',
  personal: 'border border-navy',
  health: 'border border-sage',
  social: 'bg-navy/40',
};
export const TAG_BAR: Record<Category, string> = {
  work: 'border-l-navy',
  study: 'border-l-sage',
  personal: 'border-l-navy/40',
  health: 'border-l-sage/60',
  social: 'border-l-navy/25',
};
export function Tag({ category, className }: { category: Category; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-navy/70', className)}>
      <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', TAG_DOT[category])} />
      {category}
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Priority mark — typographic, not coloured badges                  */
/* ---------------------------------------------------------------- */
const MARK: Record<Priority, string> = { high: '!!!', normal: '!!', low: '!' };
const NEXT: Record<Priority, Priority> = { high: 'normal', normal: 'low', low: 'high' };
export function PriorityMark({ priority, onChange }: { priority: Priority; onChange?: (p: Priority) => void }) {
  const content = (
    <span className={cn('num inline-block w-7 text-left text-[12px] tracking-[-0.05em]', priority === 'high' ? 'font-medium text-navy' : 'text-navy/70')}>
      {MARK[priority]}
    </span>
  );
  if (!onChange)
    return (
      <span title={`${priority} priority`}>
        {content}
        <span className="sr-only">{priority} priority</span>
      </span>
    );
  return (
    <button
      type="button"
      onClick={() => onChange(NEXT[priority])}
      aria-label={`Priority: ${priority}. Change`}
      title={`${priority} priority — click to change`}
      className="pt-0.5 transition-opacity hover:opacity-70"
    >
      {content}
    </button>
  );
}

/* ---------------------------------------------------------------- */
/* Big stat                                                          */
/* ---------------------------------------------------------------- */
export function Stat({ value, label, sub }: { value: ReactNode; label: string; sub?: ReactNode }) {
  return (
    <div>
      <p className="display text-[64px] md:text-[80px]">{value}</p>
      <p className="label mt-3">{label}</p>
      {sub && <p className="mt-1.5 text-[12px] text-navy/70">{sub}</p>}
    </div>
  );
}
