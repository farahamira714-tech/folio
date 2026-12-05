import { useStore } from '../hooks/useStore';
import { startOfWeek, toKey, todayKey, weekdayIndex } from '../lib/date';
import { cn } from '../lib/utils';

export function useWeeklyStats() {
  const { data } = useStore();
  const now = new Date();
  const weekStart = toKey(startOfWeek(now));
  const today = todayKey();
  const tasksDone = data.tasks.filter((t) => t.done && t.doneAt && toKey(new Date(t.doneAt)) >= weekStart).length;
  const daysElapsed = weekdayIndex(now) + 1;
  const possible = data.habits.length * daysElapsed;
  const kept = data.habits.reduce((n, h) => n + h.log.filter((k) => k >= weekStart && k <= today).length, 0);
  // Study sessions (pomodoro and stopwatch) feed the hours
  const seconds = data.focus.filter((f) => f.date >= weekStart).reduce((n, f) => n + f.seconds, 0);
  return { tasksDone, kept, possible, hours: seconds / 3600 };
}

export function WeeklyStats({ layout = 'stack' }: { layout?: 'stack' | 'row' }) {
  const { tasksDone, kept, possible, hours } = useWeeklyStats();
  const items = [
    { value: String(tasksDone).padStart(2, '0'), label: 'Tasks done' },
    {
      value: (
        <>
          {kept}
          <span className="text-[0.45em] italic text-navy/70">/{possible}</span>
        </>
      ),
      label: 'Habits kept',
    },
    { value: hours.toFixed(1), label: 'Study hours' },
  ];
  return (
    <dl className={cn(layout === 'row' ? 'grid grid-cols-3 gap-6' : 'divide-y divide-hair')}>
      {items.map((it) => (
        <div key={it.label} className={cn(layout === 'stack' ? 'flex items-end justify-between gap-4 py-5 first:pt-0 last:pb-0' : '')}>
          <dt className={cn('label', layout === 'row' && 'order-2 mt-3')}>{it.label}</dt>
          <dd className="display text-[56px] md:text-[68px]">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
