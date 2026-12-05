import { useEffect, useRef, useState } from 'react';
import { Settings2 } from 'lucide-react';
import { useNow } from '../hooks/useNow';
import { ROUTES, type Route } from '../hooks/useRoute';
import { MONTHS, clock, dotDate, isoWeek } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { SettingsModal } from './SettingsModal';
import { useStore } from '../hooks/useStore';
import { useEdition } from '../hooks/useTheme';
import { MusicButton } from './Music';

export function Masthead({ route }: { route: Route }) {
  const now = useNow(1000);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Other parts of the page (e.g. the backup reminder) can ask Settings to open
  useEffect(() => {
    const open = () => setSettingsOpen(true);
    window.addEventListener('folio:open-settings', open);
    return () => window.removeEventListener('folio:open-settings', open);
  }, []);
  return (
    <header className="pt-5 md:pt-8">
      <div className="flex items-end justify-between gap-4 border-b border-navy pb-3 md:pb-4">
        <a href="#/today" className="display text-[44px] leading-[0.8] md:text-[68px]" aria-label="Folio — home">
          Folio<span className="text-terra">.</span>
        </a>
        <div className="hidden flex-col items-center gap-2.5 pb-1 sm:flex">
          <p className="label text-center">
            No. <span className="num">{isoWeek(now)}</span> — {MONTHS[now.getMonth()]} <span className="num">{now.getFullYear()}</span>
          </p>
          <EditionToggle />
        </div>
        <div className="pb-0.5 text-right">
          <p className="num text-[13px] leading-none" aria-label="Current time">
            <time dateTime={now.toISOString()}>{clock(now, true)}</time>
          </p>
          <p className="num mt-1.5 text-[11px] leading-none text-navy/70">{dotDate(now)}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2 border-b border-hair py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <Nav route={route} />
        <div className="flex shrink-0 items-center justify-end gap-5 border-t border-hair/60 pt-2 sm:justify-start sm:border-0 sm:pt-0 md:gap-6">
          <EditionToggle className="mr-auto sm:hidden" />
          <MusicButton />
          <button type="button" onClick={() => setSettingsOpen(true)} className="btn-ghost" aria-haspopup="dialog">
            <Settings2 {...icon} size={14} />
            <span className="hidden sm:inline">Settings</span>
            <span className="sr-only sm:hidden">Settings</span>
          </button>
        </div>
      </div>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}

/** "DAY EDITION / NIGHT EDITION" — two words, the current one in full ink */
function EditionToggle({ className }: { className?: string }) {
  const { updateSettings } = useStore();
  const { night } = useEdition();
  const item = (label: string, active: boolean, theme: 'day' | 'night') => (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => updateSettings({ theme })}
      className={cn(
        'relative uppercase transition-colors duration-200',
        active ? 'text-navy' : 'text-navy/70 hover:text-navy',
      )}
    >
      {label}
      <span className="hidden sm:inline"> edition</span>
      <span aria-hidden className={cn('absolute inset-x-0 -bottom-1 h-px origin-left bg-terra transition-transform duration-200', active ? 'scale-x-100' : 'scale-x-0')} />
    </button>
  );
  return (
    <div role="group" aria-label="Edition" className={cn('label flex items-center gap-1.5 text-[10px]', className)}>
      {item('Day', !night, 'day')}
      <span aria-hidden className="text-navy/30">
        /
      </span>
      {item('Night', night, 'night')}
    </div>
  );
}

function Nav({ route }: { route: Route }) {
  const listRef = useRef<HTMLOListElement>(null);
  // on very narrow screens the nav scrolls sideways: keep the current page in view
  useEffect(() => {
    const ol = listRef.current;
    const a = ol?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!ol || !a || ol.scrollWidth <= ol.clientWidth) return;
    ol.scrollTo({ left: a.offsetLeft - (ol.clientWidth - a.offsetWidth) / 2 });
  }, [route]);
  return (
    <nav aria-label="Primary" className="-mx-1 min-w-0">
      <ol ref={listRef} className="scrollbar-none relative flex items-baseline justify-between gap-x-2 gap-y-1 overflow-x-auto whitespace-nowrap px-1 text-[13px] sm:flex-wrap sm:justify-start sm:gap-x-3 sm:overflow-visible md:gap-x-1.5">
        {ROUTES.map((r, i) => {
          const active = r.route === route;
          return (
            <li key={r.route} className="flex items-baseline gap-1.5">
              {i > 0 && (
                <span aria-hidden className="hidden text-navy/30 md:inline">
                  /
                </span>
              )}
              <a
                href={`#/${r.route}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-block px-0.5 py-1 transition-colors duration-200',
                  active ? 'font-serif text-[19px] italic leading-none text-navy' : 'text-navy/70 hover:text-navy',
                )}
              >
                {r.label}
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-0.5 bottom-0 h-px origin-left bg-terra transition-transform duration-200',
                    active ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
