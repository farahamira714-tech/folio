import { useStore } from '../../hooks/useStore';
import { eventsOn, tasksDue } from '../../lib/events';
import { MONTHS, WD_SHORT, monthGrid, toKey, todayKey } from '../../lib/date';
import { cn } from '../../lib/utils';
import type { PlannerViewProps } from '../PlannerView';
import { edgeVar, resolveColor } from '../../lib/palette';
import { examsOn } from '../../lib/exams';
import { ExamMark } from '../../components/Exams';

export function MonthPlanner({ cursor, onPick, onNew }: PlannerViewProps) {
  const { data } = useStore();
  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const cells = monthGrid(y, m);
  const today = todayKey();

  return (
    <div>
      <div className="grid grid-cols-7 border-b border-navy pb-2">
        {WD_SHORT.map((d, i) => (
          <span key={d} className={cn('label px-1 md:px-2', i >= 5 && 'text-navy/70')}>
            <span className="md:hidden">{d.slice(0, 1)}</span>
            <span className="hidden md:inline">{d}</span>
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((d, i) => {
          const key = toKey(d);
          const inMonth = d.getMonth() === m;
          const isToday = key === today;
          // Daily routines would put the same dots on every day, so they are left out here
          const events = eventsOn(data.events, key).filter((e) => e.repeat !== 'daily');
          const due = tasksDue(data.tasks, key);
          const exams = examsOn(data.exams, key);
          const total = events.length + due.length + exams.length;
          // A day with nothing at all (daily routines included) opens the new-event sheet; others open the day view
          const blank = total === 0 && eventsOn(data.events, key).length === 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => (blank ? onNew({ date: key, start: '09:00', end: '10:00' }) : onPick(d, 'day'))}
              aria-label={
                blank
                  ? `${d.getDate()} ${MONTHS[d.getMonth()]}: nothing planned. Add an event`
                  : `${d.getDate()} ${MONTHS[d.getMonth()]}: ${exams.length ? `${exams.map((x) => `exam ${x.title}`).join(', ')}, ` : ''}${events.length} events, ${due.length} tasks due`
              }
              className={cn(
                'group relative flex min-h-[72px] flex-col border-b border-hair p-1.5 text-left transition-colors duration-200 hover:bg-paper md:min-h-[128px] md:p-2.5',
                i % 7 !== 0 && 'border-l',
              )}
            >
              <span
                className={cn(
                  'display flex h-9 w-9 items-center justify-center rounded-full text-[22px] leading-none md:h-11 md:w-11 md:text-[28px]',
                  isToday && 'border border-terra text-terra',
                  !inMonth && 'text-navy/35',
                )}
              >
                {d.getDate()}
              </span>
              {inMonth && total > 0 && (
                <>
                  <span className="mt-auto flex flex-wrap items-center gap-1 pt-2" aria-hidden>
                    {exams.map((x) => (
                      <ExamMark key={x.id} className="mr-0.5" />
                    ))}
                    {events.slice(0, 5).map((e) => {
                      const c = resolveColor(e.color, e.subjectId, data.subjects);
                      return <span key={e.id} className="h-1.5 w-1.5 rounded-full bg-navy" style={c ? { background: edgeVar(c) } : undefined} />;
                    })}
                    {due.slice(0, 3).map((t) => (
                      <span key={t.id} className="h-1.5 w-1.5 rounded-full border border-navy" />
                    ))}
                    {total > 8 && <span className="num text-[9px] text-navy/70">+{total - 8}</span>}
                  </span>
                  <span className="mt-1.5 hidden space-y-0.5 lg:block" aria-hidden>
                    {exams.slice(0, 1).map((x) => (
                      <span key={x.id} className="block truncate font-serif text-[13px] italic leading-tight text-terra">
                        {x.title}
                      </span>
                    ))}
                    {events.slice(0, exams.length ? 1 : 2).map((e) => (
                        <span key={e.id} className="block truncate text-[11px] leading-tight text-navy/70">
                          <span className="num text-[10px]">{e.start}</span> {e.title}
                        </span>
                      ))}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-6 text-[12px] text-navy/70">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-navy" /> Event
        </span>
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full border border-navy" /> Task due
        </span>
        <span className="flex items-center gap-2">
          <ExamMark /> Exam
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-full border border-terra" /> Today
        </span>
      </div>
    </div>
  );
}
