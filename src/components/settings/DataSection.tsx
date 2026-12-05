import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { backupFilename, downloadText, makeBackup, parseBackup, type ParseResult } from '../../lib/backup';
import { fromKey, longDate, toKey } from '../../lib/date';
import type { AppData } from '../../lib/types';
import { icon } from '../../lib/utils';

type Pending = Extract<ParseResult, { ok: true }>;

export function DataSection({ onDone }: { onDone: () => void }) {
  const { data, updateSettings, replaceAll, resetAll } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const safeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (pending || confirmingReset) safeRef.current?.focus();
  }, [pending, confirmingReset]);

  const exportData = async () => {
    const stamped: AppData = { ...data, settings: { ...data.settings, lastBackupAt: new Date().toISOString() } };
    // only count it as backed up if the file was actually handed over
    if (await downloadText(backupFilename(), makeBackup(stamped))) updateSettings({ lastBackupAt: stamped.settings.lastBackupAt });
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    setPending(null);
    if (file.size > 20 * 1024 * 1024) return setImportError('That file is far too large to be a Folio backup.');
    const result = parseBackup(await file.text());
    if (!result.ok) setImportError(result.error);
    else setPending(result);
  };

  const last = data.settings.lastBackupAt;

  return (
    <div>
      <p className="label mb-4">Your data</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={exportData} className="btn">
          <Download {...icon} size={14} /> Download my data
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="btn border-hair">
          <Upload {...icon} size={14} /> Import data
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-navy/70">
        Your data lives only in this browser. Download a backup regularly.
        {last && <> Last backup: {longDate(fromKey(toKey(new Date(last))))}.</>}
      </p>

      {importError && (
        <p role="alert" className="mt-4 border-l-2 border-terra pl-4 text-[13px] leading-relaxed text-terra">
          {importError}
        </p>
      )}

      {pending && (
        <div role="alertdialog" aria-labelledby="import-title" aria-describedby="import-desc" className="mt-5 border-l-2 border-terra bg-terra/[0.06] p-5">
          <p id="import-title" className="font-serif text-[24px] italic leading-tight">
            Replace everything with this backup?
          </p>
          <p id="import-desc" className="mt-2 text-[13px] leading-relaxed">
            It contains {pending.summary}
            {pending.exportedAt && <>, saved on {longDate(new Date(pending.exportedAt))}</>}. Your current data in this browser will be replaced.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button ref={safeRef} type="button" className="btn border-hair" onClick={() => setPending(null)}>
              Keep current data
            </button>
            <button
              type="button"
              className="btn btn-solid"
              onClick={() => {
                replaceAll(pending.data);
                setPending(null);
                onDone();
              }}
            >
              Replace my data
            </button>
          </div>
        </div>
      )}

      <div className="mt-8 border-t border-hair pt-6">
        {!confirmingReset ? (
          <button type="button" className="btn-ghost hover:text-terra" onClick={() => setConfirmingReset(true)}>
            <RotateCcw {...icon} size={14} /> Reset all data
          </button>
        ) : (
          <div role="alertdialog" aria-labelledby="reset-title" aria-describedby="reset-desc" className="border-l-2 border-terra bg-terra/[0.06] p-5">
            <p id="reset-title" className="font-serif text-[24px] italic leading-tight">
              Erase everything?
            </p>
            <p id="reset-desc" className="mt-2 text-[12px] leading-relaxed text-navy/70">
              All tasks, events, habits, sessions, subjects, exams, reviews, videos, playlists and your name will be
              removed from this browser. This cannot be undone — download a backup first if in doubt.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button ref={safeRef} type="button" className="btn border-hair" onClick={() => setConfirmingReset(false)}>
                Keep my data
              </button>
              <button
                type="button"
                className="btn border-terra text-terra hover:bg-terra hover:text-cream"
                onClick={() => {
                  onDone();
                  resetAll();
                }}
              >
                Yes, erase everything
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
