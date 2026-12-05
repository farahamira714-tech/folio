import { useState, type FormEvent } from 'react';
import { ArrowUpRight, CalendarDays, Palette, Timer, X } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { useTimer } from '../hooks/useTimer';
import { navigate } from '../hooks/useRoute';
import type { ColorName, Priority, Task } from '../lib/types';
import { resolveColor } from '../lib/palette';
import { relativeDay, todayKey } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { Checkbox, EditableText, Empty, PriorityMark, Segmented, Strike } from './ui';
import { SubjectSelect, SubjectTag } from './Subject';
import { ColorSwatches } from './ColorSwatches';
import { colorAttrs, useColorMenu } from './ColorMenu';

export type TaskFilter = 'today' | 'upcoming' | 'done';
const RANK: Record<Priority, number> = { high: 0, normal: 1, low: 2 };

export function filterTasks(tasks: Task[], filter: TaskFilter, today = todayKey()): Task[] {
  if (filter === 'done')
    return tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''));
  if (filter === 'upcoming')
    return tasks
      .filter((t) => !t.done && t.due && t.due > today)
      .sort((a, b) => a.due!.localeCompare(b.due!) || RANK[a.priority] - RANK[b.priority]);
  return tasks
    .filter((t) => !t.done && (!t.due || t.due <= today))
    .sort((a, b) => RANK[a.priority] - RANK[b.priority] || (a.due ?? '9').localeCompare(b.due ?? '9'));
}

const EMPTY: Record<TaskFilter, string> = {
  today: 'Nothing pressing. Enjoy the quiet column.',
  upcoming: 'The horizon is clear. Nothing scheduled ahead.',
  done: 'Nothing crossed out yet. The first line is the hardest.',
};

export function TaskList({ limit, size = 'md' }: { limit?: number; size?: 'md' | 'lg' }) {
  const { data, addTask } = useStore();
  const today = todayKey();
  const [filter, setFilter] = useState<TaskFilter>('today');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('normal');
  const [due, setDue] = useState('');
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [color, setColor] = useState<ColorName | null>(null);

  const counts = {
    today: filterTasks(data.tasks, 'today', today).length,
    upcoming: filterTasks(data.tasks, 'upcoming', today).length,
    done: filterTasks(data.tasks, 'done', today).length,
  };
  const all = filterTasks(data.tasks, filter, today);
  const shown = limit ? all.slice(0, limit) : all;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    addTask({ title: t, priority, due: due || null, subjectId, color });
    setTitle('');
    setDue('');
    setPriority('normal');
    setColor(null);
    if (due && due > today) setFilter('upcoming');
    else if (filter === 'done') setFilter('today');
  };

  return (
    <div>
      <form onSubmit={submit} className="mb-8">
        <label htmlFor={`quick-${size}`} className="sr-only">
          New task
        </label>
        <input
          id={`quick-${size}`}
          // On the Tasks page, an empty list puts the cursor straight into the quick-add line
          autoFocus={size === 'lg' && data.tasks.length === 0}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Write a task and press Enter"
          autoComplete="off"
          className={cn('field font-serif italic', size === 'lg' ? 'text-[30px] md:text-[36px]' : 'text-[24px] md:text-[26px]')}
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="label">Priority</span>
            <Segmented
              label="Priority for new task"
              value={priority}
              onChange={setPriority}
              options={[
                { value: 'high', label: 'High' },
                { value: 'normal', label: 'Normal' },
                { value: 'low', label: 'Low' },
              ]}
            />
          </div>
          <label className="flex items-center gap-2">
            <span className="label">Due</span>
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="field num w-auto py-1 text-[12px]" />
          </label>
          <SubjectSelect value={subjectId} onChange={setSubjectId} label="Subject for new task" showLabel={false} className="w-40" />
          <div className="flex items-center gap-2">
            <span className="label">Colour</span>
            <ColorSwatches value={color} onChange={setColor} label="Colour for new task" size={14} />
          </div>
        </div>
      </form>

      <div className="mb-2 flex items-center justify-between border-b border-navy pb-2">
        <div role="tablist" aria-label="Task filter" className="-ml-2 flex">
          {(['today', 'upcoming', 'done'] as TaskFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                'relative px-2 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-200',
                filter === f ? 'text-navy' : 'text-navy/70 hover:text-navy',
              )}
            >
              {f} <span className="num ml-0.5 text-[10px]">{String(counts[f]).padStart(2, '0')}</span>
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-2 -bottom-[9px] h-[2px] origin-left bg-terra transition-transform duration-200',
                  filter === f ? 'scale-x-100' : 'scale-x-0',
                )}
              />
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="py-10">
          <Empty>{data.tasks.length === 0 ? 'A blank page is a good page.' : EMPTY[filter]}</Empty>
        </div>
      ) : (
        <ul role="tabpanel" aria-label={`${filter} tasks`} className="space-y-px">
          {shown.map((t) => (
            <TaskRow key={t.id} task={t} size={size} today={today} />
          ))}
        </ul>
      )}

      {limit && all.length > limit && (
        <a href="#/tasks" className="btn-ghost mt-5">
          {all.length - limit} more in Tasks <ArrowUpRight {...icon} size={14} />
        </a>
      )}
    </div>
  );
}

function TaskRow({ task: t, size, today }: { task: Task; size: 'md' | 'lg'; today: string }) {
  const { data, toggleTask, updateTask, deleteTask } = useStore();
  const timer = useTimer();
  const overdue = !t.done && t.due && t.due < today;
  const color = resolveColor(t.color, t.subjectId, data.subjects);
  const c = colorAttrs(color);
  const menu = useColorMenu(t.title, t.color, (v) => updateTask(t.id, { color: v }));
  return (
    <li
      {...menu.bind}
      style={c.style}
      className={cn(
        'group flex items-start gap-3 border-b border-l-[3px] border-hair border-l-transparent py-3.5 pl-3 pr-2 md:gap-4',
        c.className,
      )}
    >
      <Checkbox checked={t.done} onChange={() => toggleTask(t.id)} label={`Done: ${t.title}`} className="mt-0.5" />
      <PriorityMark priority={t.priority} onChange={(p) => updateTask(t.id, { priority: p })} />
      <div className="min-w-0 flex-1">
        {t.done ? (
          <Strike done className={cn(size === 'lg' ? 'text-[17px]' : 'text-[15px]')}>
            {t.title}
          </Strike>
        ) : (
          <EditableText
            value={t.title}
            onSave={(v) => (v ? updateTask(t.id, { title: v }) : deleteTask(t.id))}
            label="Task"
            className={cn('leading-snug', size === 'lg' ? 'text-[17px]' : 'text-[15px]')}
            inputClassName="py-0 text-[15px]"
          />
        )}
        <SubjectTag id={t.subjectId} className="mt-1 flex" />
      </div>
      {t.due && (
        <a
          href={`#/planner?view=day&date=${t.due}`}
          title="Open in planner"
          className={cn(
            'num flex shrink-0 items-center gap-1.5 pt-0.5 text-[11px] uppercase tracking-[0.06em] transition-colors hover:text-navy',
            overdue && !color ? 'text-terra' : 'text-navy/70',
          )}
        >
          <CalendarDays {...icon} size={12} />
          {overdue ? `Late · ${relativeDay(t.due, today)}` : relativeDay(t.due, today)}
        </a>
      )}
      <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity duration-200 md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100">
        <button
          type="button"
          aria-label={`Colour for ${t.title}`}
          title="Colour (or right-click the row)"
          onClick={(e) => menu.openAt(e.currentTarget)}
          className="p-1 text-navy/70 hover:text-navy"
        >
          <Palette {...icon} size={14} />
        </button>
        {!t.done && (
          <button
            type="button"
            aria-label={`Study ${t.title}`}
            title="Study this task"
            onClick={() => {
              timer.linkTask(t.id);
              navigate('study');
            }}
            className="p-1 text-navy/70 hover:text-navy"
          >
            <Timer {...icon} size={14} />
          </button>
        )}
        <button type="button" aria-label={`Delete ${t.title}`} onClick={() => deleteTask(t.id)} className="p-1 text-navy/70 hover:text-terra">
          <X {...icon} size={14} />
        </button>
      </div>
    </li>
  );
}
