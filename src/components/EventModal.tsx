import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Field, Modal, Segmented, Tag } from './ui';
import { SubjectSelect } from './Subject';
import { useStore } from '../hooks/useStore';
import type { Category, ColorName, PlannerEvent, Repeat } from '../lib/types';
import { ColorSwatches } from './ColorSwatches';
import { CATEGORIES } from '../lib/events';
import { fromMinutes, toMinutes, todayKey } from '../lib/date';
import { icon } from '../lib/utils';

export type EventDraft = Partial<PlannerEvent>;

export function EventModal({ draft, onClose }: { draft: EventDraft | null; onClose: () => void }) {
  return (
    <Modal
      open={!!draft}
      onClose={onClose}
      kicker={draft?.id ? 'Planner — edit' : 'Planner — new entry'}
      title={draft?.id ? <>Revise the <em>plan</em></> : <>Pencil it <em>in</em></>}
    >
      {draft && <EventForm draft={draft} onDone={onClose} />}
    </Modal>
  );
}

function EventForm({ draft, onDone }: { draft: EventDraft; onDone: () => void }) {
  const { addEvent, updateEvent, deleteEvent } = useStore();
  const [title, setTitle] = useState(draft.title ?? '');
  const [date, setDate] = useState(draft.date ?? todayKey());
  const [start, setStart] = useState(draft.start ?? '09:00');
  const [end, setEnd] = useState(draft.end ?? '10:00');
  const [category, setCategory] = useState<Category>(draft.category ?? 'work');
  const [notes, setNotes] = useState(draft.notes ?? '');
  const [repeat, setRepeat] = useState<Repeat>(draft.repeat ?? 'none');
  const [subjectId, setSubjectId] = useState<string | null>(draft.subjectId ?? null);
  const [color, setColor] = useState<ColorName | null>(draft.color ?? null);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Give it a title — even a single word will do.');
      return;
    }
    const safeEnd = toMinutes(end) > toMinutes(start) ? end : fromMinutes(toMinutes(start) + 60);
    const payload = { title: title.trim(), date, start, end: safeEnd, category, subjectId, color, notes: notes.trim(), repeat };
    if (draft.id) updateEvent(draft.id, payload);
    else addEvent(payload);
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-7" noValidate>
      <Field label="Title">
        <input
          autoFocus
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError('');
          }}
          placeholder="What is it?"
          aria-invalid={!!error}
          aria-describedby={error ? 'event-error' : undefined}
          className="field font-serif text-[28px] italic"
        />
        {error && (
          <span id="event-error" role="alert" className="mt-2 block text-[12px] text-terra">
            {error}
          </span>
        )}
      </Field>

      <div className="grid grid-cols-2 gap-6 sm:grid-cols-[1.4fr_1fr_1fr]">
        <Field label="Date" className="col-span-2 sm:col-span-1">
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="field num text-[14px]" />
        </Field>
        <Field label="Start">
          <input type="time" required value={start} onChange={(e) => setStart(e.target.value)} className="field num text-[14px]" />
        </Field>
        <Field label="End">
          <input type="time" required value={end} onChange={(e) => setEnd(e.target.value)} className="field num text-[14px]" />
        </Field>
      </div>

      <div>
        <p className="label mb-2">Category</p>
        <Segmented
          label="Category"
          value={category}
          onChange={setCategory}
          options={CATEGORIES.map((c) => ({ value: c, label: <Tag category={c} className="text-inherit" /> }))}
          className="-ml-2"
        />
      </div>

      <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
        <SubjectSelect value={subjectId} onChange={setSubjectId} className="w-56" />
        <div>
          <p className="label mb-2">Colour</p>
          <ColorSwatches value={color} onChange={setColor} label="Colour" />
        </div>
      </div>

      <div>
        <p className="label mb-2">Repeat</p>
        <Segmented
          label="Repeat"
          value={repeat}
          onChange={setRepeat}
          options={[
            { value: 'none', label: 'None' },
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
          ]}
          className="-ml-2"
        />
      </div>

      <Field label="Notes">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="A line or two for later."
          className="field resize-none leading-relaxed"
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hair pt-6">
        {draft.id ? (
          <button
            type="button"
            onClick={() => {
              deleteEvent(draft.id!);
              onDone();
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
            {draft.id ? 'Save changes' : 'Add to planner'}
          </button>
        </div>
      </div>
    </form>
  );
}
