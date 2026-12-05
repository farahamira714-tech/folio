import { useMemo } from 'react';
import { useStore } from '../../hooks/useStore';
import { eventsOn, yearActivity } from '../../lib/events';
import { MONTHS, monthGrid, toKey, todayKey } from '../../lib/date';
import { cn } from '../../lib/utils';
import type { PlannerViewProps } from '../PlannerView';
import { ExamMark } from '../../components/Exams';

const SHADE = ['', 'bg-navy/10', 'bg-navy/25', 'bg-navy/45', 'bg-navy/70'];
// Asymmetric rhythm: months start at different heights on large screens
const OFFSET = ['', 'lg:mt-14', 'lg:mt-4', 'lg:mt-24', 'lg:mt-8', '', 'lg:mt-16', 'lg:mt-2', 'lg:mt-10', 'lg:mt-20', '', 'lg:mt-12'];

export function YearPlanner({ cursor, onPick, onNew }: PlannerViewProps) {
  const { data } = useStore();
  const year = cursor.getFullYear();
  const activity = useMemo(() => yearActivity(data.tasks, data.events, year), [data.tasks, data.events, year]);
  const today = todayKey();
  const examDays = useMemo(() => {
    const m = new Map<string, string>();
    for (const x of data.exams) m.set(x.date, m.has(x.date) ? `${m.get(x.date)}, ${x.title}` : x.title);
    return m;
  }, [data.exams]);
  const total = [...activity.values()].reduce((a, b) => a + b, 0);
  const busiest = [...activity.entries()].sort((a, b) => b[1] - a[1])[0];

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-10">
        {MONTHS.map((name, m) => {
          const cells = monthGrid(year, m);
          const isCurrent = new Date().getFullYear() === year && new Date().getMonth() === m;
          return (
            <section key={name} className={cn(OFFSET[m])} aria-label={`${name} ${year}`}>
              <button
                type="button"
                onClick={() => onPick(new Date(year, m, 1), 'month')}
                className="mb-3 flex w-full items-baseline justify-between border-b border-navy pb-2 text-left"
              >
                <span className={cn('font-serif text-[26px] italic leading-none', isCurrent && 'text-terra')}>{name}</span>
                <span className="num text-[10px] text-navy/70">{String(m + 1).padStart(2, '0')}</span>
              </button>
              <div className="grid grid-cols-7 gap-[3px]">
                {cells.map((d) => {
                  const key = toKey(d);
                  if (d.getMonth() !== m) return <span key={key} aria-hidden className="aspect-square" />;
                  const n = activity.get(key) ?? 0;
                  const isToday = key === today;
                  const exam = examDays.get(key);
                  return (
                    <span
                      key={key}
                      onClick={() =>
                        n === 0 && !exam && eventsOn(data.events, key).length === 0
                          ? onNew({ date: key, start: '09:00', end: '10:00' })
                          : onPick(d, 'day')
                      }
                      title={`${d.getDate()} ${name}: ${exam ? `exam: ${exam}. ` : ''}${n} ${n === 1 ? 'item' : 'items'}`}
                      aria-hidden
                      className={cn(
                        'relative grid aspect-square cursor-pointer place-items-center border border-hair transition-transform duration-200 hover:scale-125',
                        SHADE[Math.min(n, 4)],
                        isToday && 'outline outline-[1.5px] outline-offset-1 outline-terra',
                      )}
                    >
                      {exam && <ExamMark className="h-[5px] w-[5px]" />}
                    </span>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div className="mt-16 grid grid-cols-12 gap-6 border-t border-navy pt-6">
        <div className="col-span-12 flex items-center gap-3 md:col-span-4">
          <span className="label">Less</span>
          {SHADE.map((s, i) => (
            <span key={i} className={cn('h-3.5 w-3.5 border border-hair', s)} />
          ))}
          <span className="label">More</span>
          <span className="label ml-4 flex items-center gap-2">
            <ExamMark /> Exam
          </span>
        </div>
        <p className="col-span-12 text-[13px] text-navy/70 md:col-span-6 md:col-start-7 md:text-right">
          <span className="num text-navy">{total}</span> tasks and events across {year}
          {busiest && (
            <>
              {' '}· busiest day <span className="num text-navy">{busiest[0].split('-').reverse().slice(0, 2).join('.')}</span>
            </>
          )}
          . Daily routines are left out of the shading.
        </p>
      </div>
    </div>
  );
}
