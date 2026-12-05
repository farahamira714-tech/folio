import { useEffect, useState } from 'react';
import { Share2 } from 'lucide-react';
import { shareSite } from '../lib/share';
import { cn, icon } from '../lib/utils';

export const SHARE_FOLIO_LABEL = 'Share Folio with a friend';

/**
 * "Share Folio with a friend": the system share sheet where there is one, otherwise the link is copied.
 * `staticMarkup` renders the same button without React handlers, for pre-rendered pages
 * (a small inline script wires it up there, via data-share-folio).
 */
export function ShareFolioButton({ className, staticMarkup = false }: { className?: string; staticMarkup?: boolean }) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(''), 2400);
    return () => window.clearTimeout(t);
  }, [note]);

  const onClick = async () => {
    const outcome = await shareSite();
    if (outcome === 'copied') setNote('Link copied');
    else if (outcome === 'failed') setNote('Copy failed — try again');
  };

  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      <button
        type="button"
        data-share-folio={staticMarkup ? '' : undefined}
        onClick={staticMarkup ? undefined : onClick}
        className="btn-ghost min-h-[44px] text-navy hover:text-terra"
      >
        <Share2 {...icon} size={14} /> {SHARE_FOLIO_LABEL}
      </button>
      <span role="status" aria-live="polite" data-share-note={staticMarkup ? '' : undefined} className="label text-terra">
        {note}
      </span>
    </span>
  );
}
