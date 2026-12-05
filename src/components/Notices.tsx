import type { ReactNode } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { needsBackupNudge } from '../lib/backup';
import { isSunday, issueNumber, weekStartOf } from '../lib/weekly';
import { yearIssueSeason } from '../lib/yearIssue';
import { openYearIssue } from './YearIssue';
import { icon } from '../lib/utils';

export const openSettings = () => window.dispatchEvent(new Event('folio:open-settings'));

/** A quiet, dismissable strip — never a pop-up */
export function Notice({ children, action, onDismiss }: { children: ReactNode; action?: ReactNode; onDismiss: () => void }) {
  return (
    <div role="status" className="flex animate-fade flex-wrap items-center gap-x-6 gap-y-3 border-y border-hair py-4 pl-4 [border-left:2px_solid_rgb(var(--terra))]">
      <p className="min-w-0 flex-1 font-serif text-[20px] italic leading-snug md:text-[22px]">{children}</p>
      {action}
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="p-1.5 text-navy/70 transition-colors hover:text-navy">
        <X {...icon} size={15} />
      </button>
    </div>
  );
}

/** Dashboard notices: weekly issue, Year Issue and backup reminder (each optional) */
export function Notices({ extra }: { extra?: ReactNode }) {
  const { data, updateSettings } = useStore();
  const backup = needsBackupNudge(data);
  const week = weekStartOf();
  // Sunday: the week's issue is ready (until dismissed for this week)
  const weekly = isSunday() && data.settings.weeklyBannerDismissed !== week;
  // 1 December – 31 January: the Year Issue
  const season = yearIssueSeason();
  const year = season !== null && data.settings.yearBannerDismissed !== season;
  if (!backup && !extra && !weekly && !year) return null;
  return (
    <div className="space-y-3 pb-12">
      {year && (
        <Notice
          onDismiss={() => updateSettings({ yearBannerDismissed: season })}
          action={
            <button type="button" onClick={() => openYearIssue({ year: season!, save: true })} className="btn-ghost">
              Open it <ArrowUpRight {...icon} size={14} />
            </button>
          }
        >
          Your Year Issue is out. <span className="text-navy/70">{season} in a few bright pages.</span>
        </Notice>
      )}
      {weekly && (
        <Notice
          onDismiss={() => updateSettings({ weeklyBannerDismissed: week })}
          action={
            <a href="#/weekly" className="btn-ghost">
              Read it <ArrowUpRight {...icon} size={14} />
            </a>
          }
        >
          Your weekly issue is ready. <span className="text-navy/70">No. {issueNumber(week)}, fresh off the press.</span>
        </Notice>
      )}
      {extra}
      {backup && (
        <Notice
          onDismiss={() => updateSettings({ backupNudgeDismissedAt: new Date().toISOString() })}
          action={
            <button type="button" onClick={openSettings} className="btn-ghost">
              Back up now <ArrowUpRight {...icon} size={14} />
            </button>
          }
        >
          {data.settings.lastBackupAt ? 'It’s been a while since your last backup.' : 'Your pages live only in this browser.'} A copy takes a second.
        </Notice>
      )}
    </div>
  );
}
