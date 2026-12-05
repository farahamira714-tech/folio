import { useEffect, useState } from 'react';
import { ArrowUpRight, Flag, Maximize2, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { openFocus } from './FocusMode';
import { useStore } from '../hooks/useStore';
import { PHASE_LABEL, formatClock, useTimer, type Phase, type TimerMode } from '../hooks/useTimer';
import { MOMENT_LINES, pick } from '../lib/motivation';
import { cn, icon } from '../lib/utils';
import { ProgressLine, Segmented } from './ui';
import { SubjectSelect } from './Subject';

const clamp = (v: number, min: number, max: number, fallback: number) =>
  Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : fallback;

/** The one timer UI: large on the Study page, compact on the dashboard */
export function StudyTimer({ size = 'lg' }: { size?: 'lg' | 'compact' }) {
  const t = useTimer();
  const lg = size === 'lg';
  const isPomo = t.mode === 'pomodoro';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Segmented<TimerMode>
          label="Timer mode"
          value={t.mode}
          onChange={t.setMode}
          options={[
            { value: 'stopwatch', label: 'Stopwatch' },
            { value: 'pomodoro', label: 'Pomodoro' },
          ]}
          className={cn('-ml-2', t.running && 'pointer-events-none opacity-60')}
        />
        {isPomo && (
          <p className="label">
            Round <span className="num text-navy">{t.round}</span> of <span className="num text-navy">{t.rounds}</span>
          </p>
        )}
      </div>

      {isPomo && lg && (
        <Segmented<Phase>
          label="Pomodoro phase"
          value={t.phase}
          onChange={t.setPhase}
          options={(['focus', 'short', 'long'] as Phase[]).map((p) => ({ value: p, label: PHASE_LABEL[p] }))}
          className="-ml-2 mt-3"
        />
      )}

      <p
        role="timer"
        aria-live="off"
        aria-label={`${t.mode === 'stopwatch' ? 'Elapsed' : 'Remaining'}: ${formatClock(t.display, t.mode === 'stopwatch')}`}
        className={cn(
          'num font-light leading-[0.82] tracking-[-0.065em] transition-colors duration-300',
          lg ? 'mb-6 mt-8 text-[clamp(84px,14.5vw,212px)] md:mt-10' : 'my-6 text-[clamp(60px,7.5vw,104px)]',
          isPomo && t.phase !== 'focus' ? 'text-sage' : 'text-navy',
        )}
      >
        {formatClock(t.display, t.mode === 'stopwatch')}
      </p>

      {isPomo ? (
        <ProgressLine value={t.total ? t.elapsed / t.total : 0} label={`${PHASE_LABEL[t.phase]} progress`} />
      ) : (
        <div aria-hidden className="relative h-px w-full bg-navy/15">
          {/* stopwatch: the line sweeps once per minute */}
          <div className="absolute left-0 top-[-0.5px] h-[2px] bg-navy/60 transition-[width] duration-300" style={{ width: `${((t.elapsed % 60) / 60) * 100}%` }} />
        </div>
      )}

      {lg && <MomentLine />}

      <div className={cn('flex flex-wrap items-center gap-3', lg ? 'mt-6' : 'mt-6')}>
        <button type="button" onClick={t.toggle} className="btn btn-solid min-w-[124px] justify-center">
          {t.running ? <Pause {...icon} size={14} /> : <Play {...icon} size={14} />}
          {t.running ? 'Pause' : t.elapsed > 0 ? 'Resume' : 'Start'}
        </button>
        <button type="button" onClick={t.reset} className="btn border-hair" aria-label="Reset timer" title="Reset">
          <RotateCcw {...icon} size={14} />
          <span className="hidden sm:inline">Reset</span>
        </button>
        {isPomo ? (
          <button type="button" onClick={t.skip} className="btn border-hair" aria-label="Skip to next phase" title="Skip">
            <SkipForward {...icon} size={14} />
            <span className="hidden sm:inline">Skip</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={t.finish}
            disabled={t.elapsed === 0}
            className="btn border-hair"
            title="Save this run to the session log (one minute or more)"
          >
            <Flag {...icon} size={14} />
            <span className="hidden sm:inline">Finish</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => t.setMuted(!t.muted)}
          aria-pressed={t.muted}
          aria-label={t.muted ? 'Unmute chime' : 'Mute chime'}
          title={t.muted ? 'Chime is muted' : 'Chime is on'}
          className="p-2.5 text-navy/70 transition-colors hover:text-navy"
        >
          {t.muted ? <VolumeX {...icon} size={16} /> : <Volume2 {...icon} size={16} />}
        </button>
        {lg && (
          <button type="button" onClick={openFocus} className="btn-ghost ml-auto" title="Focus mode (F)">
            <Maximize2 {...icon} size={14} /> Focus mode
          </button>
        )}
        {lg && (
          <span className="label hidden basis-full text-[10px] md:block">
            <kbd className="num mr-1.5 border border-navy/30 px-1.5 py-0.5 text-[10px] normal-case tracking-normal">Space</kbd>
            start / pause
            <kbd className="num mx-1.5 ml-4 border border-navy/30 px-1.5 py-0.5 text-[10px] normal-case tracking-normal">F</kbd>
            focus mode
          </span>
        )}
      </div>

      {lg ? (
        <>
          <SubjectField />
          {isPomo && <Durations />}
        </>
      ) : (
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="min-w-0 truncate font-serif text-[18px] italic text-navy/70">{t.subject || 'Nothing in particular — just attention'}</p>
          <span className="flex shrink-0 items-center gap-4">
            <button type="button" onClick={openFocus} className="btn-ghost" title="Focus mode (F)">
              <Maximize2 {...icon} size={14} /> Focus
            </button>
            <a href="#/study" className="btn-ghost">
              Study <ArrowUpRight {...icon} size={14} />
            </a>
          </span>
        </div>
      )}
    </div>
  );
}

/** Short message for key moments; fades in, then fades out on its own */
function MomentLine() {
  const { moment } = useTimer();
  const [text, setText] = useState('');
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!moment) return;
    setText(pick(MOMENT_LINES[moment.kind], moment.id * 1000));
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), 9000);
    return () => window.clearTimeout(id);
  }, [moment]);
  return (
    <p
      aria-live="polite"
      className={cn(
        'mt-5 min-h-[30px] font-serif text-[22px] italic leading-snug text-navy/80 transition-opacity duration-700 md:text-[24px]',
        visible ? 'opacity-100' : 'opacity-0',
      )}
    >
      {text}
    </p>
  );
}

function SubjectField() {
  const { data } = useStore();
  const t = useTimer();
  const open = data.tasks.filter((x) => !x.done);
  return (
    <div className="mt-10 grid gap-6 sm:grid-cols-[1fr_auto_auto] sm:items-end">
      <SubjectSelect value={t.subjectId} onChange={t.setSubjectId} className="sm:order-last sm:w-44" />
      <label className="block">
        <span className="label mb-1 block">What are you studying?</span>
        <input
          value={t.subject}
          onChange={(e) => t.setSubject(e.target.value)}
          placeholder="Optional — a chapter, a subject, a problem set"
          autoComplete="off"
          className="field font-serif text-[22px] italic md:text-[24px]"
        />
      </label>
      {open.length > 0 && (
        <label className="block sm:w-56">
          <span className="label mb-1 block">or link a task</span>
          <select
            value={t.taskId ?? ''}
            onChange={(e) => t.linkTask(e.target.value || null)}
            className="field cursor-pointer appearance-none text-[13px]"
          >
            <option value="">No task</option>
            {open.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

function Durations() {
  const { data, updateSettings } = useStore();
  const s = data.settings;
  const fields: { key: 'work' | 'break' | 'longBreak' | 'rounds'; label: string; max: number; fallback: number }[] = [
    { key: 'work', label: 'Focus', max: 180, fallback: 25 },
    { key: 'break', label: 'Short break', max: 60, fallback: 5 },
    { key: 'longBreak', label: 'Long break', max: 90, fallback: 15 },
    { key: 'rounds', label: 'Rounds', max: 12, fallback: 4 },
  ];
  return (
    <details className="group mt-8 border-t border-hair pt-4">
      <summary className="label cursor-pointer list-none transition-colors hover:text-navy">
        <span className="inline-block w-4 transition-transform duration-200 group-open:rotate-45">+</span> Durations
      </summary>
      <div className="mt-4 grid max-w-lg grid-cols-2 gap-6 sm:grid-cols-4">
        {fields.map((f) => (
          <label key={f.key}>
            <span className="label mb-1 block text-[10px]">
              {f.label}
              {f.key !== 'rounds' && ', min'}
            </span>
            <input
              type="number"
              min={1}
              max={f.max}
              value={s[f.key]}
              onChange={(e) => updateSettings({ [f.key]: clamp(e.target.valueAsNumber, 1, f.max, f.fallback) })}
              className="field num"
            />
          </label>
        ))}
      </div>
    </details>
  );
}
