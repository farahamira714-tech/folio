import { useState, type FormEvent, type ReactNode } from 'react';
import { useStore } from '../hooks/useStore';
import { Field, Modal } from './ui';
import { NAME_MAX } from './Welcome';
import { DataSection } from './settings/DataSection';
import { SubjectsSection } from './settings/SubjectsSection';
import { AppearanceSection } from './settings/AppearanceSection';
import { YearSection } from './settings/YearSection';
import { SharingSection } from './settings/SharingSection';

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      kicker="Settings"
      title={
        <>
          A few <em>preferences</em>
        </>
      }
    >
      <div className="space-y-12">
        <ProfileForm onDone={onClose} />
        <SettingsBlock index="02" title="Appearance">
          <AppearanceSection />
        </SettingsBlock>
        <SettingsBlock index="03" title="Subjects">
          <SubjectsSection />
        </SettingsBlock>
        <SettingsBlock index="04" title="The Year Issue">
          <YearSection onDone={onClose} />
        </SettingsBlock>
        <SettingsBlock index="05" title="Sharing">
          <SharingSection />
        </SettingsBlock>
        <SettingsBlock index="06" title="Data">
          <DataSection onDone={onClose} />
        </SettingsBlock>
      </div>
    </Modal>
  );
}

export function SettingsBlock({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-navy pt-5">
      <h3 className="mb-6 flex items-baseline gap-3">
        <span className="label num">{index}</span>
        <span className="display text-[30px]">{title}</span>
      </h3>
      {children}
    </section>
  );
}

const clamp = (v: number, min: number, max: number, fallback: number) =>
  Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : fallback;

/** Name and timer preferences: edited together, applied with Save */
function ProfileForm({ onDone }: { onDone: () => void }) {
  const { data, updateSettings } = useStore();
  const [name, setName] = useState(data.settings.name);
  const [work, setWork] = useState(data.settings.work);
  const [brk, setBrk] = useState(data.settings.break);
  const [longBrk, setLongBrk] = useState(data.settings.longBreak);
  const [rounds, setRounds] = useState(data.settings.rounds);
  const [muted, setMuted] = useState(data.settings.muted);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = name.trim();
    if (!v) {
      setError('The greeting needs a name — any name.');
      return;
    }
    updateSettings({
      name: v.slice(0, NAME_MAX),
      work: clamp(work, 1, 180, 25),
      break: clamp(brk, 1, 60, 5),
      longBreak: clamp(longBrk, 1, 90, 15),
      rounds: clamp(rounds, 1, 12, 4),
      muted,
    });
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <Field label="What should we call you?">
        <input
          autoFocus
          maxLength={NAME_MAX}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          aria-invalid={!!error}
          aria-describedby={error ? 'settings-error' : undefined}
          className="field font-serif text-[28px] italic"
        />
        {error && (
          <span id="settings-error" role="alert" className="mt-2 block text-[12px] text-terra">
            {error}
          </span>
        )}
      </Field>

      <div>
        <p className="label mb-4">Pomodoro</p>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Field label="Focus, min">
            <input type="number" min={1} max={180} value={work} onChange={(e) => setWork(e.target.valueAsNumber)} className="field num" />
          </Field>
          <Field label="Short, min">
            <input type="number" min={1} max={60} value={brk} onChange={(e) => setBrk(e.target.valueAsNumber)} className="field num" />
          </Field>
          <Field label="Long, min">
            <input type="number" min={1} max={90} value={longBrk} onChange={(e) => setLongBrk(e.target.valueAsNumber)} className="field num" />
          </Field>
          <Field label="Rounds">
            <input type="number" min={1} max={12} value={rounds} onChange={(e) => setRounds(e.target.valueAsNumber)} className="field num" />
          </Field>
        </div>
        <label className="mt-6 flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={!muted} onChange={(e) => setMuted(!e.target.checked)} className="h-4 w-4 accent-navy" />
          <span className="text-[13px]">Soft chime when a session ends</span>
        </label>
      </div>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onDone} className="btn border-hair">
          Cancel
        </button>
        <button type="submit" className="btn btn-solid">
          Save
        </button>
      </div>
    </form>
  );
}
