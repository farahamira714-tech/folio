import { useStore } from '../hooks/useStore';
import { findSubject, subjectVar, timeBySubject, thisWeekRange } from '../lib/subjects';
import type { SubjectColor } from '../lib/types';
import { formatDuration } from '../lib/date';
import { cn } from '../lib/utils';
import { Empty } from './ui';

export function SubjectDot({ color, className }: { color: SubjectColor | null; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full', !color && 'border border-navy/50', className)}
      style={color ? { background: subjectVar(color) } : undefined}
    />
  );
}

/** Small coloured dot + subject name in small uppercase — never a big badge */
export function SubjectTag({ id, className }: { id: string | null | undefined; className?: string }) {
  const { data } = useStore();
  const s = findSubject(data.subjects, id);
  if (!s) return null;
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-navy/70', className)}>
      <SubjectDot color={s.color} />
      <span className="truncate">{s.name}</span>
    </span>
  );
}

export function SubjectSelect({
  value,
  onChange,
  label = 'Subject',
  className,
  showLabel = true,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  label?: string;
  className?: string;
  showLabel?: boolean;
}) {
  const { data } = useStore();
  if (data.subjects.length === 0) return null;
  const current = findSubject(data.subjects, value);
  return (
    <label className={cn('block', className)}>
      <span className={cn('label mb-1 block', !showLabel && 'sr-only')}>{label}</span>
      <span className="relative flex items-center">
        <SubjectDot color={current?.color ?? null} className="absolute left-0" />
        <select
          value={current?.id ?? ''}
          onChange={(e) => onChange(e.target.value || null)}
          className="field cursor-pointer appearance-none pl-4 text-[13px]"
        >
          <option value="">No subject</option>
          {data.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}

/** "This week by subject" — thin horizontal bars in subject colours */
export function SubjectWeek({ from, to, className }: { from?: string; to?: string; className?: string }) {
  const { data } = useStore();
  const range = from && to ? { from, to } : thisWeekRange();
  const rows = timeBySubject(data, range.from, range.to);
  const max = Math.max(...rows.map((r) => r.seconds), 1);
  if (rows.length === 0) return <Empty className={cn('text-[20px] md:text-[22px]', className)}>No study time logged this week yet.</Empty>;
  return (
    <ul className={cn('space-y-4', className)}>
      {rows.map((r) => (
        <li key={r.id ?? 'none'}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2 font-serif text-[19px] leading-tight">
              <SubjectDot color={r.color} />
              <span className="truncate">{r.name}</span>
            </span>
            <span className="num shrink-0 text-[12px] text-navy/70">{formatDuration(r.seconds)}</span>
          </div>
          <div className="mt-1.5 h-px w-full bg-navy/10">
            <div
              className="h-[2px] -translate-y-[0.5px] transition-[width] duration-500 ease-out"
              style={{ width: `${(r.seconds / max) * 100}%`, background: r.color ? subjectVar(r.color) : 'rgb(var(--ink) / 0.4)' }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
