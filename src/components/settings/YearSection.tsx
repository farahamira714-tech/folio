import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatDuration } from '../../lib/date';
import { icon } from '../../lib/utils';
import { openYearIssue } from '../YearIssue';

export function YearSection({ onDone }: { onDone: () => void }) {
  const { data } = useStore();
  const year = new Date().getFullYear();
  const open = (detail: Parameters<typeof openYearIssue>[0]) => {
    onDone();
    // let the settings sheet close first
    requestAnimationFrame(() => openYearIssue(detail));
  };
  const issues = [...data.yearIssues].sort((a, b) => b.year - a.year);
  return (
    <div>
      <p className="max-w-md text-[13px] leading-relaxed text-navy/70">
        Every December, your year comes back as a short story in bright pages. It’s out from 1 December to 31 January — or peek early.
      </p>
      <button type="button" className="btn mt-5" onClick={() => open({ year })}>
        Preview my year so far <ArrowUpRight {...icon} size={14} />
      </button>
      {issues.length > 0 && (
        <div className="mt-8">
          <p className="label mb-3">Past issues</p>
          <ul className="border-t border-hair">
            {issues.map((i) => (
              <li key={i.year} className="border-b border-hair">
                <button type="button" onClick={() => open({ year: i.year, stats: i.stats })} className="flex w-full items-baseline justify-between gap-4 py-3 text-left hover:bg-paper/70">
                  <span className="font-serif text-[24px]">
                    The Year Issue <em>{i.year}</em>
                  </span>
                  <span className="num text-[11px] text-navy/70">{formatDuration(i.stats.seconds)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
