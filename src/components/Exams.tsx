import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import type { Exam } from '../lib/types';
import { countdownWord, daysUntil, upcomingExams } from '../lib/exams';
import { WEEKDAYS, fromKey, longDate, shortDate, todayKey, weekdayIndex } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { Empty, Field, Modal } from './ui';
import { SubjectSelect, SubjectTag } from './Subject';

export type ExamDraft = Partial<Exam>;

/** The exam marker used everywhere (planner included): a small terracotta diamond */
export function ExamMark({ className, muted = false }: { className?: string; muted?: boolean }) {
  return <span aria-hidden className={cn('inline-block h-[7px] w-[7px] shrink-0 rotate-45', muted ? 'bg-navy/40' : 'bg-terra', className)} />;
}

export function ExamLabel({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-terra', className)}>
      <ExamMark className="h-[6px] w-[6px]" /> Exam
    </span>
  );
}

export const examWhen = (e: Exam) => `${longDate(fromKey(e.date))}${e.time ? ` · ${e.time}` : ''}`;

/* ---------------------------------------------------------------- */
/* Modal                                                             */
/* ---------------------------------------------------------------- */
export function ExamModal({ draft, onClose }: { draft: ExamDraft | null; onClose: () => void }) {
  return (
    <Modal
      open={!!draft}
      onClose={onClose}
      kicker={draft?.id ? 'Exams — edit' : 'Exams — new date'}
      title={draft?.id ? <>Revise the <em>date</em></> : <>Mark the <em>date</em></>}
    >
      {draft && <ExamForm draft={draft} onDone={onClose} />}
    </Modal>
  );
}

function ExamForm({ draft, onDone }: { draft: ExamDraft; onDone: () => void }) {
  const { addExam, updateExam, deleteExam } = useStore();
  const [title, setTitle] = useState(draft.title ?? '');
  const [date, setDate] = useState(draft.date ?? '');
  const [time, setTime] = useState(draft.time ?? '');
  const [subjectId, setSubjectId] = useState<string | null>(draft.subjectId ?? null);
  const [note, setNote] = useState(draft.note ?? '');
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Name the exam — "Biology final" is plenty.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Pick the date of the exam.');
    const payload = { title: title.trim().slice(0, 80), date, time: time || null, subjectId, note: note.trim() };
    if (draft.id) updateExam(draft.id, payload);
    else addExam(payload);
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      <Field label="Exam">
        <input
          autoFocus
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError('');
          }}
          placeholder="e.g. Organic chemistry final"
          className="field font-serif text-[28px] italic"
          aria-invalid={!!error}
          aria-describedby={error ? 'exam-error' : undefined}
        />
      </Field>
      <div className="grid grid-cols-2 gap-6">
        <Field label="Date">
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setError('');
            }}
            className="field num text-[14px]"
          />
        </Field>
        <Field label="Time (optional)">
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field num text-[14px]" />
        </Field>
      </div>
      <SubjectSelect value={subjectId} onChange={setSubjectId} className="max-w-xs" />
      <Field label="Note">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Room, chapters, what to bring." className="field resize-none leading-relaxed" />
      </Field>
      {error && (
        <p id="exam-error" role="alert" className="text-[12px] text-terra">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hair pt-6">
        {draft.id ? (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Delete “${draft.title}”?`)) {
                deleteExam(draft.id!);
                onDone();
              }
            }}
            className="btn-ghost hover:text-terra"
          >
            <Trash2 {...icon} size={14} /> Delete
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-3">
          <button type="button" onClick={onDone} className="btn border-hair">
            Cancel
          </button>
          <button type="submit" className="btn btn-solid">
            {draft.id ? 'Save changes' : 'Add exam'}
          </button>
        </div>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------- */
/* Countdown: huge serif numerals for the next exam                  */
/* ---------------------------------------------------------------- */
export function Countdown({ exam, size = 'lg' }: { exam: Exam; size?: 'lg' | 'xl' }) {
  const days = daysUntil(exam.date);
  const word = countdownWord(days);
  const big = size === 'xl' ? 'text-[clamp(120px,22vw,300px)]' : 'text-[clamp(110px,16vw,200px)]';
  return (
    <div>
      {word ? (
        <p className={cn('display italic text-terra', size === 'xl' ? 'text-[clamp(96px,16vw,220px)]' : 'text-[clamp(84px,12vw,150px)]')}>{word}</p>
      ) : (
        <p className={cn('display leading-[0.8]', big)} aria-label={`${days} days until ${exam.title}`}>
          {days}
        </p>
      )}
      {!word && <p className="label mt-4 text-terra">Days until</p>}
    </div>
  );
}

/** Dashboard block: next exam + the following few */
export function ExamCountdownBlock() {
  const { data } = useStore();
  const [draft, setDraft] = useState<ExamDraft | null>(null);
  const upcoming = upcomingExams(data.exams);
  const next = upcoming[0];

  return (
    <div>
      {!next ? (
        <div>
          <Empty>No exams on the calendar. Enjoy the open road.</Empty>
          <button type="button" className="btn mt-6" onClick={() => setDraft({ date: todayKey() })}>
            <Plus {...icon} size={14} /> Add an exam
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-x-6 gap-y-10">
          <div className="col-span-12 md:col-span-6">
            <Countdown exam={next} />
            <button type="button" onClick={() => setDraft(next)} className="mt-6 block text-left">
              <span className="font-serif text-[30px] italic leading-tight md:text-[36px]">{next.title}</span>
            </button>
            <p className="num mt-2 text-[12px] uppercase tracking-[0.08em] text-navy/70">{examWhen(next)}</p>
            <SubjectTag id={next.subjectId} className="mt-2 flex" />
          </div>
          <div className="col-span-12 md:col-span-5 md:col-start-8 md:pt-6">
            <p className="label mb-3">After that</p>
            {upcoming.length < 2 ? (
              <p className="font-serif text-[20px] italic text-navy/70">Nothing else scheduled.</p>
            ) : (
              <ExamList exams={upcoming.slice(1, 4)} onEdit={setDraft} />
            )}
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              <button type="button" className="btn-ghost" onClick={() => setDraft({ date: todayKey() })}>
                <Plus {...icon} size={14} /> Add an exam
              </button>
              <a href="#/exams" className="btn-ghost">
                All exams <ArrowUpRight {...icon} size={14} />
              </a>
            </div>
          </div>
        </div>
      )}
      <ExamModal draft={draft} onClose={() => setDraft(null)} />
    </div>
  );
}

export function ExamList({ exams, onEdit, past = false }: { exams: Exam[]; onEdit?: (e: Exam) => void; past?: boolean }) {
  return (
    <ul className="border-t border-navy">
      {exams.map((e) => {
        const d = fromKey(e.date);
        const days = daysUntil(e.date);
        return (
          <li key={e.id} className="border-b border-hair">
            <button
              type="button"
              onClick={() => onEdit?.(e)}
              disabled={!onEdit}
              className="grid w-full grid-cols-[52px_1fr_auto] items-baseline gap-4 py-3.5 text-left transition-colors hover:bg-paper/70 disabled:hover:bg-transparent"
            >
              <span className="num leading-tight">
                <span className="block text-[20px]">{String(d.getDate()).padStart(2, '0')}</span>
                <span className="label text-[9px]">{shortDate(d).split(' ')[1]}</span>
              </span>
              <span className="min-w-0">
                <span className={cn('flex items-center gap-2 text-[16px] leading-snug', past && 'text-navy/70')}>
                  <ExamMark muted={past} />
                  <span className="truncate">{e.title}</span>
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="num text-[11px] text-navy/70">
                    {WEEKDAYS[weekdayIndex(d)].slice(0, 3)}
                    {e.time ? ` · ${e.time}` : ''}
                  </span>
                  <SubjectTag id={e.subjectId} />
                </span>
                {e.note && <span className="mt-1 block truncate text-[12px] text-navy/70">{e.note}</span>}
              </span>
              <span className="num shrink-0 text-[11px] uppercase tracking-[0.06em] text-navy/70">
                {past ? 'Done' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `in ${days}d`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
