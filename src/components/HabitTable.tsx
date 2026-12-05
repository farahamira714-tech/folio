import { useRef, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Plus, Settings2, Trash2 } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { WD_SHORT, toKey, todayKey, weekDays } from '../lib/date';
import { monthCompletion, streak } from '../lib/habits';
import { cn, icon } from '../lib/utils';
import { Checkbox, EditableText, Empty, ProgressLine } from './ui';
import { ColorSwatches } from './ColorSwatches';
import { useColorMenus } from './ColorMenu';
import { colorVars, type ColorName } from '../lib/palette';

export function HabitTable() {
  const { data, toggleHabit, addHabit, renameHabit, deleteHabit, moveHabit, setHabitColor } = useStore();
  const colorMenu = useColorMenus();
  const [color, setColor] = useState<ColorName | null>(null);
  const [manage, setManage] = useState(false);
  const [name, setName] = useState('');
  const newHabitRef = useRef<HTMLInputElement>(null);
  const today = todayKey();
  const days = weekDays(new Date());
  const pct = monthCompletion(data.habits);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHabit(name.trim(), color);
    setName('');
    setColor(null);
  };

  return (
    <div>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[640px] border-collapse">
          <caption className="sr-only">Habits this week, with current streaks</caption>
          <thead>
            <tr className="border-b border-navy">
              <th scope="col" className="label pb-3 text-left font-medium">Habit</th>
              <th scope="col" className="label w-[110px] pb-3 text-left font-medium md:w-[140px]">Streak</th>
              {days.map((d, i) => {
                const isToday = toKey(d) === today;
                return (
                  <th key={i} scope="col" className="w-11 pb-3 text-center font-medium md:w-14">
                    <span className={cn('label block', isToday && 'text-terra')}>{WD_SHORT[i].slice(0, 2)}</span>
                    <span className={cn('num mt-1.5 block text-[11px]', isToday ? 'text-terra' : 'text-navy/70')}>{d.getDate()}</span>
                  </th>
                );
              })}
              {manage && (
                <th scope="col" className="w-[104px] pb-3">
                  <span className="sr-only">Arrange</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {data.habits.map((h, idx) => {
              const s = streak(h.log, today);
              const keptToday = h.log.includes(today);
              return (
                <tr
                  key={h.id}
                  {...colorMenu(h.name, h.color, (v) => setHabitColor(h.id, v)).bind}
                  style={h.color ? colorVars(h.color) : undefined}
                  className={cn('group border-b border-hair transition-colors duration-200 hover:bg-paper/70', h.color && 'habit-colored')}
                >
                  <th scope="row" className="py-4 pr-4 text-left font-normal md:py-5">
                    {manage ? (
                      <>
                        <EditableText
                          value={h.name}
                          onSave={(v) => v && renameHabit(h.id, v)}
                          label="Habit name"
                          className="font-serif text-[22px] leading-tight md:text-[26px]"
                          inputClassName="font-serif text-[22px]"
                        />
                        <ColorSwatches value={h.color} onChange={(c) => setHabitColor(h.id, c)} label={`Colour for ${h.name}`} size={12} className="mt-2" />
                      </>
                    ) : (
                      <span className="font-serif text-[22px] leading-tight md:text-[26px]">{h.name}</span>
                    )}
                  </th>
                  <td className="py-4 md:py-5">
                    <span className="flex items-baseline gap-2">
                      <span
                        className={cn('display text-[44px] leading-none transition-colors duration-200 md:text-[56px]', h.color ? 'habit-streak' : keptToday ? 'text-terra' : 'text-navy')}
                        aria-label={`${s} day streak`}
                      >
                        {s}
                      </span>
                      <span className="label text-[10px]" aria-hidden>
                        {s === 1 ? 'day' : 'days'}
                      </span>
                    </span>
                  </td>
                  {days.map((d, i) => {
                    const k = toKey(d);
                    const isToday = k === today;
                    const future = k > today;
                    return (
                      <td key={i} className={cn('text-center', isToday && 'bg-terra/[0.06]')}>
                        <Checkbox
                          checked={h.log.includes(k)}
                          onChange={() => toggleHabit(h.id, k)}
                          disabled={future}
                          accent={isToday}
                          label={`${h.name} — ${WD_SHORT[i]} ${d.getDate()}`}
                        />
                      </td>
                    );
                  })}
                  {manage && (
                    <td className="text-right">
                      <div className="flex justify-end gap-0.5">
                        <button type="button" disabled={idx === 0} onClick={() => moveHabit(h.id, -1)} aria-label={`Move ${h.name} up`} className="p-1.5 text-navy/70 hover:text-navy disabled:opacity-25">
                          <ArrowUp {...icon} size={14} />
                        </button>
                        <button type="button" disabled={idx === data.habits.length - 1} onClick={() => moveHabit(h.id, 1)} aria-label={`Move ${h.name} down`} className="p-1.5 text-navy/70 hover:text-navy disabled:opacity-25">
                          <ArrowDown {...icon} size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete “${h.name}” and its history?`)) deleteHabit(h.id);
                          }}
                          aria-label={`Delete ${h.name}`}
                          className="p-1.5 text-navy/70 hover:text-terra"
                        >
                          <Trash2 {...icon} size={14} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {data.habits.length === 0 && (
        <div className="border-b border-hair py-12">
          <Empty>No habits yet.</Empty>
          <button type="button" className="btn mt-6" onClick={() => newHabitRef.current?.focus()}>
            <Plus {...icon} size={14} /> Add your first habit
          </button>
        </div>
      )}

      <div className="mt-10 grid grid-cols-12 gap-x-6 gap-y-8">
        <div className="col-span-12 md:col-span-5">
          <p className="label mb-3">Completion, this month</p>
          <p className="display text-[72px] md:text-[96px]">
            {Math.round(pct * 100)}
            <span className="text-[0.45em] italic text-navy/70">%</span>
          </p>
          <ProgressLine value={pct} label="Monthly habit completion" className="mt-5 max-w-sm" />
        </div>
        <div className="col-span-12 md:col-span-6 md:col-start-7 md:pt-8">
          <form onSubmit={submit} className="flex items-end gap-4">
            <label className="flex-1">
              <span className="label mb-1 block">New habit</span>
              <input ref={newHabitRef} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Stretch before bed" className="field font-serif text-[20px] italic" />
            </label>
            <button type="submit" className="btn" disabled={!name.trim()}>
              Add
            </button>
          </form>
          <div className="mt-3 flex items-center gap-2">
            <span className="label">Colour</span>
            <ColorSwatches value={color} onChange={setColor} label="Colour for the new habit" size={14} />
          </div>
          {data.habits.length > 0 && (
            <button type="button" onClick={() => setManage((m) => !m)} aria-pressed={manage} className="btn-ghost mt-5">
              <Settings2 {...icon} size={14} /> {manage ? 'Done arranging' : 'Rename, reorder, delete'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
