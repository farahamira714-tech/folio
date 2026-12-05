import { useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, MousePointerClick, Plus } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { eventsOn, tasksDue } from '../lib/events';
import { MONTHS, addDays, addMonths, daysInMonth, fromKey, isoWeek, longDate, shortDate, toKey, todayKey, weekDays } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { PageHeader } from '../components/ui';
import { EventModal, type EventDraft } from '../components/EventModal';
import { DayPlanner } from './planner/DayPlanner';
import { WeekPlanner } from './planner/WeekPlanner';
import { MonthPlanner } from './planner/MonthPlanner';
import { YearPlanner } from './planner/YearPlanner';

export type PlannerMode = 'day' | 'week' | 'month' | 'year';
const MODES: PlannerMode[] = ['day', 'week', 'month', 'year'];

export interface PlannerViewProps {
  cursor: Date;
  onNew: (d: EventDraft) => void;
  onEdit: (d: EventDraft) => void;
  onPick: (date: Date, mode: PlannerMode) => void;
}

export function PlannerView({ params }: { params: URLSearchParams }) {
  const initialMode = (MODES as string[]).includes(params.get('view') ?? '') ? (params.get('view') as PlannerMode) : 'week';
  const initialDate = params.get('date') && /^\d{4}-\d{2}-\d{2}$/.test(params.get('date')!) ? fromKey(params.get('date')!) : new Date();
  const { data } = useStore();
  const [mode, setMode] = useState<PlannerMode>(initialMode);
  const [cursor, setCursor] = useState<Date>(initialDate);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const step = (dir: 1 | -1) => {
    setCursor((c) =>
      mode === 'day' ? addDays(c, dir) : mode === 'week' ? addDays(c, 7 * dir) : mode === 'month' ? addMonths(c, dir) : addMonths(c, 12 * dir),
    );
  };

  const onTabKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const j = (i + dir + MODES.length) % MODES.length;
    setMode(MODES[j]);
    tabs.current[j]?.focus();
  };

  const week = weekDays(cursor);
  const periodDays =
    mode === 'day'
      ? [cursor]
      : mode === 'week'
        ? week
        : mode === 'month'
          ? Array.from({ length: daysInMonth(cursor.getFullYear(), cursor.getMonth()) }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1))
          : Array.from({ length: 366 }, (_, i) => new Date(cursor.getFullYear(), 0, i + 1)).filter((d) => d.getFullYear() === cursor.getFullYear());
  const periodEmpty = !periodDays.some((d) => {
    const k = toKey(d);
    return eventsOn(data.events, k).length > 0 || tasksDue(data.tasks, k).length > 0;
  });
  const periodTitle =
    mode === 'day' ? (
      <>
        {longDate(cursor).split(',')[0]}, <em>{shortDate(cursor)}</em>
      </>
    ) : mode === 'week' ? (
      <>
        Week <em>{isoWeek(cursor)}</em>
      </>
    ) : mode === 'month' ? (
      <>
        <em>{MONTHS[cursor.getMonth()]}</em> {cursor.getFullYear()}
      </>
    ) : (
      <>
        The year <em>{cursor.getFullYear()}</em>
      </>
    );
  const periodSub =
    mode === 'week' ? `${shortDate(week[0])} — ${shortDate(week[6])} ${week[6].getFullYear()}` : mode === 'day' ? String(cursor.getFullYear()) : '';

  const props: PlannerViewProps = {
    cursor,
    onNew: setDraft,
    onEdit: setDraft,
    onPick: (d, m) => {
      setCursor(d);
      setMode(m);
    },
  };

  return (
    <>
      <PageHeader
        index="02"
        label="Planner"
        vertical={`Weekly planner — Vol. ${isoWeek(cursor)}`}
        title={
          <>
            Plan <em>gently</em>.
          </>
        }
        intro="Four ways to look at the same time. Click an empty hour to pencil something in; drag cards across the week to move them."
      />

      <div className="sticky top-0 z-20 -mx-4 border-y border-navy bg-cream/95 px-4 backdrop-blur-[2px] sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14 xl:mr-0">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div role="tablist" aria-label="Planner view" className="-ml-2 flex items-center">
            {MODES.map((m, i) => (
              <span key={m} className="flex items-center">
                {i > 0 && (
                  <span aria-hidden className="px-1 text-navy/30">
                    ·
                  </span>
                )}
                <button
                  ref={(el) => (tabs.current[i] = el)}
                  type="button"
                  role="tab"
                  id={`tab-${m}`}
                  aria-selected={mode === m}
                  aria-controls="planner-panel"
                  tabIndex={mode === m ? 0 : -1}
                  onKeyDown={(e) => onTabKey(e, i)}
                  onClick={() => setMode(m)}
                  className={cn(
                    'relative px-2 py-1.5 text-[12px] font-medium uppercase tracking-[0.24em] transition-colors duration-200',
                    mode === m ? 'text-navy' : 'text-navy/70 hover:text-navy',
                  )}
                >
                  {m}
                  <span
                    aria-hidden
                    className={cn(
                      'absolute inset-x-2 -bottom-[13px] h-[2px] origin-left bg-terra transition-transform duration-200',
                      mode === m ? 'scale-x-100' : 'scale-x-0',
                    )}
                  />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => step(-1)} aria-label={`Previous ${mode}`} className="p-2 text-navy/70 transition-colors hover:text-navy">
              <ArrowLeft {...icon} />
            </button>
            <button type="button" onClick={() => setCursor(new Date())} className="btn-ghost px-2 py-1.5">
              Today
            </button>
            <button type="button" onClick={() => step(1)} aria-label={`Next ${mode}`} className="p-2 text-navy/70 transition-colors hover:text-navy">
              <ArrowRight {...icon} />
            </button>
            <button
              type="button"
              onClick={() => setDraft({ date: mode === 'day' ? toKey(cursor) : todayKey(), start: '09:00', end: '10:00' })}
              className="btn ml-3 py-2"
            >
              <Plus {...icon} size={14} /> New
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 pb-8 pt-10 md:pt-14">
        <h2 className="display text-[clamp(44px,6vw,80px)]" aria-live="polite">
          {periodTitle}
        </h2>
        {periodSub && <p className="num pb-2 text-[12px] uppercase tracking-[0.2em] text-navy/70">{periodSub}</p>}
      </div>

      {periodEmpty && (
        <p className="-mt-2 mb-8 flex items-center gap-3 font-serif text-[22px] italic text-navy/70 md:text-[24px]">
          <MousePointerClick {...icon} size={18} />
          Click any slot to add an event.
        </p>
      )}

      <div id="planner-panel" role="tabpanel" aria-labelledby={`tab-${mode}`} className="pb-24">
        {mode === 'day' && <DayPlanner {...props} />}
        {mode === 'week' && <WeekPlanner {...props} />}
        {mode === 'month' && <MonthPlanner {...props} />}
        {mode === 'year' && <YearPlanner {...props} />}
      </div>

      <EventModal draft={draft} onClose={() => setDraft(null)} />
    </>
  );
}
