import { useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { SUBJECT_COLORS, subjectVar } from '../../lib/subjects';
import type { SubjectColor } from '../../lib/types';
import { icon } from '../../lib/utils';
import { EditableText } from '../ui';
import { ColorSwatches } from '../ColorSwatches';

/** The shared palette, without a "none" option: a subject always has a colour */
function ColorPicker({ value, onChange, label }: { value: SubjectColor; onChange: (c: SubjectColor) => void; label: string }) {
  return <ColorSwatches value={value} onChange={(c) => c && onChange(c)} label={label} allowNone={false} size={14} />;
}

export function SubjectsSection() {
  const { data, addSubject, updateSubject, deleteSubject } = useStore();
  const [name, setName] = useState('');
  const [color, setColor] = useState<SubjectColor>(SUBJECT_COLORS[data.subjects.length % SUBJECT_COLORS.length].id);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = name.trim();
    if (!v) return;
    if (data.subjects.some((s) => s.name.toLowerCase() === v.toLowerCase())) return setError('There is already a subject with that name.');
    addSubject(v.slice(0, 40), color);
    setName('');
    setError('');
    setColor(SUBJECT_COLORS[(data.subjects.length + 1) % SUBJECT_COLORS.length].id);
  };

  return (
    <div>
      {data.subjects.length === 0 ? (
        <p className="mb-6 font-serif text-[20px] italic text-navy/70">No subjects yet. Add the ones you study to tag tasks, events and sessions.</p>
      ) : (
        <ul className="mb-6 border-t border-hair">
          {data.subjects.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hair py-3">
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: subjectVar(s.color) }} />
              <EditableText
                value={s.name}
                onSave={(v) => v && updateSubject(s.id, { name: v.slice(0, 40) })}
                label="Subject name"
                className="min-w-0 flex-1 font-serif text-[20px]"
                inputClassName="font-serif text-[18px]"
              />
              <ColorPicker value={s.color} onChange={(c) => updateSubject(s.id, { color: c })} label={`Colour for ${s.name}`} />
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete “${s.name}”? Tasks, events and sessions tagged with it stay, just untagged.`)) deleteSubject(s.id);
                }}
                aria-label={`Delete ${s.name}`}
                className="p-1 text-navy/70 transition-colors hover:text-terra"
              >
                <X {...icon} size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} noValidate className="space-y-3">
        <div className="flex items-end gap-4">
          <label className="flex-1">
            <span className="label mb-1 block">New subject</span>
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              maxLength={40}
              placeholder="e.g. Chemistry"
              className="field font-serif text-[20px] italic"
            />
          </label>
          <button type="submit" className="btn mb-1" disabled={!name.trim()}>
            <Plus {...icon} size={14} /> Add
          </button>
        </div>
        <ColorPicker value={color} onChange={setColor} label="Colour for the new subject" />
        {error && (
          <p role="alert" className="text-[12px] text-terra">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
