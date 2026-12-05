import { Repeat2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { useNow } from '../../hooks/useNow';
import { eventsOn, isDoneOn, layoutLanes, tasksDue } from '../../lib/events';
import { fromMinutes, pad, toKey, toMinutes, todayKey } from '../../lib/date';
import { cn, icon } from '../../lib/utils';
import { Checkbox, Empty, PriorityMark, Strike, TAG_BAR, Tag } from '../../components/ui';
import type { PlannerViewProps } from '../PlannerView';
import { SubjectTag } from '../../components/Subject';
import { colorAttrs, useColorMenus } from '../../components/ColorMenu';
import { resolveColor } from '../../lib/palette';
import { examsOn } from '../../lib/exams';
import { ExamLabel } from '../../components/Exams';

const START = 6;
const END = 24;
const ROW = 64;

export function DayPlanner({ cursor, onNew, onEdit }: PlannerViewProps) {
  const { data, toggleTask, toggleEventDone, updateEvent } = useStore();
  const colorMenu = useColorMenus();
  const now = useNow(60_000);
  const key = toKey(cursor);
  const isToday = key === todayKey();
  const events = eventsOn(data.events, key);
  const due = tasksDue(data.tasks, key);
  const exams = examsOn(data.exams, key);
  const { placed, lanes } = layoutLanes(events);
  const hours = Array.from({ length: END - START }, (_, i) => START + i);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  return (
    <div className="grid grid-cols-12 gap-x-6 gap-y-10">
      <div className="col-span-12 lg:col-span-8">
        {exams.length > 0 && (
          <ul className="mb-4 space-y-2">
            {exams.map((x) => (
              <li key={x.id}>
                <a href="#/exams" className="flex flex-wrap items-center gap-x-4 gap-y-1 border border-dashed border-terra/60 px-3 py-2.5 transition-colors hover:bg-terra/[0.05]">
                  <ExamLabel />
                  <span className="font-serif text-[20px] italic leading-tight">{x.title}</span>
                  {x.time && <span className="num text-[11px] text-navy/70">{x.time}</span>}
                  <SubjectTag id={x.subjectId} />
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className="relative border-t border-navy" style={{ height: hours.length * ROW }}>
          {hours.map((h, i) => (
            <div key={h} className="absolute inset-x-0 grid grid-cols-[56px_1fr] md:grid-cols-[72px_1fr]" style={{ top: i * ROW, height: ROW }}>
              <span className="num -translate-y-[1px] pt-1.5 text-[11px] text-navy/70">{pad(h)}:00</span>
              <button
                type="button"
                onClick={() => onNew({ date: key, start: `${pad(h)}:00`, end: fromMinutes((h + 1) * 60) })}
                aria-label={`Add an event at ${pad(h)}:00`}
                className="group relative border-b border-hair text-left transition-colors duration-200 hover:bg-paper"
              >
                <span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-dashed border-navy/[0.07]" />
                <span className="label pointer-events-none absolute left-3 top-2 text-[10px] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  + Add
                </span>
              </button>
            </div>
          ))}

          {/* events */}
          <div className="pointer-events-none absolute inset-y-0 left-[56px] right-0 md:left-[72px]">
            {placed.map(({ item: e, lane }) => {
              const s = Math.max(toMinutes(e.start), START * 60);
              const en = Math.min(Math.max(toMinutes(e.end), s + 20), END * 60);
              const top = ((s - START * 60) / 60) * ROW;
              const height = Math.max(28, ((en - s) / 60) * ROW - 4);
              const done = isDoneOn(e, key);
              const current = isToday && nowMin >= toMinutes(e.start) && nowMin < toMinutes(e.end);
              const c = colorAttrs(resolveColor(e.color, e.subjectId, data.subjects));
              return (
                <div
                  key={e.id}
                  className="pointer-events-auto absolute px-1"
                  style={{ top: top + 2, height, left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%` }}
                >
                  <div
                    {...colorMenu(e.title, e.color, (v) => updateEvent(e.id, { color: v })).bind}
                    style={c.style}
                    className={cn(
                      'lift group flex h-full overflow-hidden border border-l-2 border-hair bg-paper text-left',
                      current ? 'border-l-terra' : TAG_BAR[e.category],
                      c.className,
                    )}
                  >
                    <button type="button" onClick={() => onEdit(e)} className="min-w-0 flex-1 px-3 py-2 text-left">
                      <span className="num block text-[10px] text-navy/70">
                        {e.start}–{e.end}
                      </span>
                      <Strike done={done} className="mt-0.5 block truncate text-[14px] leading-tight">
                        {e.title}
                      </Strike>
                      {height > 70 && (
                        <span className="mt-2 flex items-center gap-2">
                          <Tag category={e.category} />
                          <SubjectTag id={e.subjectId} />
                          {e.repeat !== 'none' && <Repeat2 {...icon} size={11} className="text-navy/70" />}
                        </span>
                      )}
                    </button>
                    {height > 40 && (
                      <div className="p-2">
                        <Checkbox size="sm" checked={done} onChange={() => toggleEventDone(e.id, key)} label={`${e.title} done`} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {isToday && nowMin >= START * 60 && (
            <div aria-hidden className="pointer-events-none absolute left-[56px] right-0 z-10 md:left-[72px]" style={{ top: ((nowMin - START * 60) / 60) * ROW }}>
              <div className="relative h-px bg-terra">
                <span className="absolute -left-1 -top-[3px] h-[7px] w-[7px] rounded-full bg-terra" />
              </div>
            </div>
          )}
        </div>
      </div>

      <aside className="col-span-12 md:col-span-8 lg:col-span-3 lg:col-start-10 lg:mt-20">
        <p className="label mb-3">Due this day</p>
        {due.length === 0 ? (
          <Empty className="text-[20px] md:text-[22px]">No deadlines. Spend it how you like.</Empty>
        ) : (
          <ul className="border-t border-navy">
            {due.map((t) => (
              <li key={t.id} className="flex items-start gap-3 border-b border-hair py-3">
                <Checkbox size="sm" checked={t.done} onChange={() => toggleTask(t.id)} label={`Done: ${t.title}`} className="mt-0.5" />
                <PriorityMark priority={t.priority} />
                <Strike done={t.done} className="text-[14px] leading-snug">
                  {t.title}
                </Strike>
              </li>
            ))}
          </ul>
        )}
        <p className="label mb-3 mt-12">Summary</p>
        <p className="font-serif text-[22px] italic leading-snug">
          {events.length === 0
            ? 'An unwritten day.'
            : `${events.length} ${events.length === 1 ? 'block' : 'blocks'}, ${Math.round(
                events.reduce((n, e) => n + Math.max(0, toMinutes(e.end) - toMinutes(e.start)), 0) / 6,
              ) / 10} hours planned.`}
        </p>
      </aside>
    </div>
  );
}
