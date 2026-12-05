import { useStore } from '../hooks/useStore';
import { MONTHS, daysInMonth, pad, todayKey } from '../lib/date';
import { bestStreak, streak } from '../lib/habits';
import { cn } from '../lib/utils';
import { PageHeader, Section } from '../components/ui';
import { HabitTable } from '../components/HabitTable';

export function HabitsView() {
  const { data, toggleHabit } = useStore();
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const dim = daysInMonth(y, m);
  const today = todayKey();
  const days = Array.from({ length: dim }, (_, i) => `${y}-${pad(m + 1)}-${pad(i + 1)}`);
  const longest = data.habits.reduce((best, h) => Math.max(best, bestStreak(h.log)), 0);
  const current = data.habits.reduce((best, h) => Math.max(best, streak(h.log, today)), 0);

  return (
    <>
      <PageHeader
        index="04"
        label="Habits"
        vertical="Habit ledger — kept daily"
        title={
          <>
            Habits, <em>daily</em>.
          </>
        }
        intro="A ledger of small promises. Check a box to keep the day; a streak turns terracotta once it’s kept today."
      >
        <div className="col-span-12 mt-12 flex gap-12 md:col-span-6 md:col-start-2 lg:-mt-4">
          <div>
            <p className="display text-[64px]">{current}</p>
            <p className="label mt-2">Longest running</p>
          </div>
          <div>
            <p className="display text-[64px] italic text-navy/70">{longest}</p>
            <p className="label mt-2">Best ever</p>
          </div>
        </div>
      </PageHeader>

      <Section index="4.1" label="This week" vertical="Week at a glance" title={<>The <em>week</em>.</>}>
        <HabitTable />
      </Section>

      <Section
        index="4.2"
        label={`${MONTHS[m]} ledger`}
        vertical={`${MONTHS[m]} ${y}`}
        title={
          <>
            The whole <em>month</em>.
          </>
        }
      >
        {data.habits.length === 0 ? null : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[860px] border-collapse">
              <caption className="sr-only">Habit log for {MONTHS[m]}</caption>
              <thead>
                <tr className="border-b border-navy">
                  <th scope="col" className="label w-56 pb-3 text-left font-medium">
                    Habit
                  </th>
                  {days.map((k, i) => (
                    <th key={k} scope="col" className={cn('num pb-3 text-center text-[10px] font-normal', k === today ? 'text-terra' : 'text-navy/70')}>
                      {i + 1}
                    </th>
                  ))}
                  <th scope="col" className="label w-16 pb-3 text-right font-medium">
                    %
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.habits.map((h) => {
                  const kept = days.filter((k) => k <= today && h.log.includes(k)).length;
                  const elapsed = days.filter((k) => k <= today).length;
                  return (
                    <tr key={h.id} className="border-b border-hair">
                      <th scope="row" className="py-3 pr-4 text-left font-serif text-[19px] font-normal leading-tight">
                        {h.name}
                      </th>
                      {days.map((k, i) => {
                        const on = h.log.includes(k);
                        const future = k > today;
                        return (
                          <td key={k} className="text-center">
                            <button
                              type="button"
                              disabled={future}
                              onClick={() => toggleHabit(h.id, k)}
                              aria-pressed={on}
                              aria-label={`${h.name}, ${MONTHS[m]} ${i + 1}`}
                              className={cn(
                                'mx-auto block h-3.5 w-3.5 rounded-full border transition-colors duration-200 disabled:cursor-default',
                                on ? (k === today ? 'border-terra bg-terra' : 'border-navy bg-navy') : 'border-navy/30 hover:border-navy',
                                future && 'border-dashed border-navy/15',
                                k === today && !on && 'border-terra',
                              )}
                            />
                          </td>
                        );
                      })}
                      <td className="num text-right text-[13px]">{elapsed ? Math.round((kept / elapsed) * 100) : 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
