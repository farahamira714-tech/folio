import { useState, type DragEvent } from 'react';
import { GripVertical, Plus, Repeat2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { eventsOn, isDoneOn, tasksDue } from '../../lib/events';
import { WD_SHORT, toKey, todayKey, weekDays } from '../../lib/date';
import { cn, icon } from '../../lib/utils';
import { Checkbox, Strike, TAG_BAR, Tag } from '../../components/ui';
import type { PlannerViewProps } from '../PlannerView';
import { SubjectTag } from '../../components/Subject';
import { colorAttrs, useColorMenus } from '../../components/ColorMenu';
import { resolveColor } from '../../lib/palette';
import { examsOn } from '../../lib/exams';
import { ExamLabel } from '../../components/Exams';

export function WeekPlanner({ cursor, onNew, onEdit, onPick }: PlannerViewProps) {
  const { data, moveEvent, toggleTask, updateEvent } = useStore();
  const colorMenu = useColorMenus();
  const days = weekDays(cursor);
  const today = todayKey();
  const [over, setOver] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const onDrop = (e: DragEvent, key: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (id) moveEvent(id, key);
    setOver(null);
    setDragging(null);
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 scrollbar-thin sm:mx-0 sm:px-0">
      <div className="grid min-w-[880px] grid-cols-7 border-t border-navy">
        {days.map((d, i) => {
          const key = toKey(d);
          const isToday = key === today;
          const events = eventsOn(data.events, key);
          const due = tasksDue(data.tasks, key);
          const exams = examsOn(data.exams, key);
          return (
            <div
              key={key}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (over !== key) setOver(key);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
              }}
              onDrop={(e) => onDrop(e, key)}
              // Clicking blank space in a column adds an event (the "Add" button is the keyboard route)
              onClick={(e) => {
                if (e.target === e.currentTarget) onNew({ date: key, start: '09:00', end: '10:00' });
              }}
              className={cn(
                'flex min-h-[520px] cursor-pointer flex-col border-hair px-2 pb-4 transition-colors duration-200 hover:bg-paper/60',
                i > 0 && 'border-l',
                over === key && 'bg-terra/[0.06]',
                // editorial stagger: weekends start a little lower
                i >= 5 && 'pt-6',
              )}
            >
              <button
                type="button"
                onClick={() => onPick(d, 'day')}
                className="group mb-4 flex items-baseline justify-between border-b border-hair py-3 text-left"
                aria-label={`Open ${WD_SHORT[i]} ${d.getDate()} in day view`}
              >
                <span className={cn('label', isToday && 'text-terra')}>{WD_SHORT[i]}</span>
                <span
                  className={cn(
                    'display text-[40px] leading-none transition-colors',
                    isToday ? 'text-terra' : 'text-navy group-hover:text-navy/70',
                  )}
                >
                  {d.getDate()}
                </span>
              </button>

              {exams.length > 0 && (
                <ul className="mb-2 flex flex-col gap-2">
                  {exams.map((x) => (
                    <li key={x.id}>
                      <a href="#/exams" className="block border border-dashed border-terra/60 px-2.5 py-2 transition-colors hover:bg-terra/[0.05]">
                        <ExamLabel className="text-[9px]" />
                        <span className="mt-1 block font-serif text-[16px] italic leading-tight">{x.title}</span>
                        {x.time && <span className="num mt-0.5 block text-[10px] text-navy/70">{x.time}</span>}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <ul className="flex flex-col gap-2">
                {events.map((e) => {
                  const done = isDoneOn(e, key);
                  const movable = e.repeat === 'none';
                  const c = colorAttrs(resolveColor(e.color, e.subjectId, data.subjects));
                  return (
                    <li
                      key={e.id}
                      {...colorMenu(e.title, e.color, (v) => updateEvent(e.id, { color: v })).bind}
                      style={c.style}
                      draggable={movable}
                      onDragStart={(ev) => {
                        ev.dataTransfer.setData('text/plain', e.id);
                        ev.dataTransfer.effectAllowed = 'move';
                        setDragging(e.id);
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setOver(null);
                      }}
                      className={cn(
                        'lift group/card relative border border-l-2 border-hair bg-paper',
                        TAG_BAR[e.category],
                        movable && 'cursor-grab active:cursor-grabbing',
                        dragging === e.id && 'opacity-40',
                        c.className,
                      )}
                    >
                      <button type="button" onClick={() => onEdit(e)} className="block w-full px-2.5 py-2 text-left">
                        <span className="num flex items-center justify-between text-[10px] text-navy/70">
                          {e.start}
                          {movable ? (
                            <GripVertical {...icon} size={11} className="opacity-0 transition-opacity group-hover/card:opacity-100" />
                          ) : (
                            <Repeat2 {...icon} size={11} aria-label={`Repeats ${e.repeat}`} />
                          )}
                        </span>
                        <Strike done={done} className="mt-1 block text-[13px] leading-snug">
                          {e.title}
                        </Strike>
                        <span className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1">
                          <Tag category={e.category} className="text-[9px]" />
                          <SubjectTag id={e.subjectId} className="text-[9px]" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {due.length > 0 && (
                <ul className="mt-4 border-t border-dashed border-navy/20 pt-3">
                  <li className="label mb-2 text-[9px]">Due</li>
                  {due.map((t) => (
                    <li key={t.id} className="flex items-start gap-2 py-1">
                      <Checkbox size="sm" checked={t.done} onChange={() => toggleTask(t.id)} label={`Done: ${t.title}`} className="mt-0.5" />
                      <Strike done={t.done} className="text-[12px] leading-snug">
                        {t.title}
                      </Strike>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={() => onNew({ date: key, start: '09:00', end: '10:00' })}
                className="mt-auto flex items-center justify-center gap-1 border border-dashed border-transparent py-2 text-[10px] uppercase tracking-[0.2em] text-navy/70 transition-colors hover:border-navy/25 hover:text-navy"
                aria-label={`Add an event on ${WD_SHORT[i]} ${d.getDate()}`}
              >
                <Plus {...icon} size={12} /> Add
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[12px] text-navy/70">
        Drag a card to another day to move it. Repeating blocks (<Repeat2 {...icon} size={11} className="inline" />) are moved from their edit sheet.
      </p>
    </div>
  );
}
