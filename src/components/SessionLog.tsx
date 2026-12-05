import { X } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { WD_SHORT, clock, formatDuration, splitDuration, toKey, todayKey, weekDays } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { Empty } from './ui';
import { SubjectTag, SubjectWeek } from './Subject';

export function useSessionStats() {
  const { data } = useStore();
  const today = todayKey();
  const todays = data.focus.filter((f) => f.date === today);
  const week = weekDays(new Date()).map((d) => {
    const k = toKey(d);
    return { key: k, seconds: data.focus.filter((f) => f.date === k).reduce((n, f) => n + f.seconds, 0) };
  });
  return {
    todays,
    todaySeconds: todays.reduce((n, f) => n + f.seconds, 0),
    week,
    weekSeconds: week.reduce((n, d) => n + d.seconds, 0),
  };
}

export function SessionLog() {
  const { data, deleteSession } = useStore();
  const { todays, todaySeconds, week, weekSeconds } = useSessionStats();
  const { h, m } = splitDuration(todaySeconds);
  const today = todayKey();
  const max = Math.max(...week.map((d) => d.seconds), 1);
  const title = (id: string | null) => data.tasks.find((t) => t.id === id)?.title;

  return (
    <div className="grid grid-cols-12 gap-x-6 gap-y-14">
      <div className="col-span-12 lg:col-span-7">
        <p className="label mb-4">Today</p>
        <p className="display text-[clamp(52px,7.5vw,104px)]">
          <span>{h}</span>
          <em className="text-[0.5em] text-navy/70">h</em> <span>{m}</span>
          <em className="text-[0.5em] text-navy/70">min</em>
          <span aria-hidden className="mx-[0.18em] text-navy/30">
            ·
          </span>
          <span>{todays.length}</span> <em className="text-[0.5em] text-navy/70">{todays.length === 1 ? 'session' : 'sessions'}</em>
        </p>

        <ul className="mt-10 border-t border-navy">
          {todays.length === 0 && (
            <li className="py-8">
              <Empty className="text-[20px] md:text-[24px]">No sessions yet today. The first one is the hardest.</Empty>
            </li>
          )}
          {[...todays].reverse().map((s) => (
            <li key={s.at} className="group flex items-baseline gap-4 border-b border-hair py-3.5">
              <span className="num w-12 shrink-0 text-[12px] text-navy/70">{clock(new Date(s.at))}</span>
              <span className="min-w-0 flex-1 truncate text-[15px]">
                {s.subject || title(s.taskId) || <span className="italic text-navy/70">Untitled session</span>}
              </span>
              <SubjectTag id={s.subjectId} className="hidden max-w-[10rem] sm:inline-flex" />
              <span className="label hidden text-[10px] sm:inline">{s.kind}</span>
              <span className="num shrink-0 text-[12px]">{formatDuration(s.seconds)}</span>
              <button
                type="button"
                onClick={() => deleteSession(s.at)}
                aria-label="Remove this session from the log"
                className="p-1 text-navy/70 opacity-100 transition-opacity hover:text-terra md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100"
              >
                <X {...icon} size={13} />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="col-span-12 md:col-span-8 lg:col-span-4 lg:col-start-9 lg:mt-24">
        <p className="label mb-6">This week · {formatDuration(weekSeconds)}</p>
        <div className="flex h-36 items-end justify-between gap-2 border-b border-navy" role="img" aria-label={`Study time this week: ${week.map((d, i) => `${WD_SHORT[i]} ${formatDuration(d.seconds)}`).join(', ')}`}>
          {week.map((d) => (
            <div key={d.key} className="flex h-full flex-1 items-end justify-center" title={formatDuration(d.seconds)}>
              <div
                className={cn('w-[3px] transition-[height] duration-500 ease-out', d.key === today ? 'bg-terra' : 'bg-navy')}
                style={{ height: d.seconds ? `${Math.max(4, (d.seconds / max) * 100)}%` : '1px' }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between gap-2" aria-hidden>
          {week.map((d, i) => (
            <span key={d.key} className={cn('label flex-1 text-center text-[10px] tracking-[0.12em]', d.key === today && 'text-terra')}>
              {WD_SHORT[i].slice(0, 2)}
            </span>
          ))}
        </div>
        {data.subjects.length > 0 && (
          <div className="mt-12">
            <p className="label mb-5">This week by subject</p>
            <SubjectWeek />
          </div>
        )}
      </div>
    </div>
  );
}
