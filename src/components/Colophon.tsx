import type { ReactNode } from 'react';
import { ShareFolioButton } from './ShareFolio';

/**
 * The footer shared by the app, the welcome page and the guides.
 * `staticMarkup` is for pre-rendered pages, where the share button is wired by an inline script.
 */
export function Colophon({ staticMarkup = false, note }: { staticMarkup?: boolean; note?: ReactNode }) {
  return (
    <footer className="grid grid-cols-12 gap-x-6 gap-y-6 border-t border-navy py-10 md:py-14">
      <div className="col-span-12 md:col-span-4">
        <a href="/" className="display inline-block text-[40px] transition-opacity hover:opacity-80" aria-label="Folio — open the app">
          Folio<span className="text-terra">.</span>
        </a>
        <ul className="mt-4 flex flex-wrap items-center gap-x-6">
          <li>
            <a href="/guides" className="btn-ghost min-h-[44px] text-navy hover:text-terra">
              Guides
            </a>
          </li>
          <li>
            <ShareFolioButton staticMarkup={staticMarkup} />
          </li>
        </ul>
      </div>
      <p className="col-span-12 max-w-sm text-[12px] leading-relaxed text-navy/70 md:col-span-4">
        Set in Instrument Serif, Inter Tight and JetBrains Mono. Everything you write stays in this browser — nothing leaves the page.
      </p>
      <p className="col-span-12 text-[12px] leading-relaxed text-navy/70 md:col-span-4 md:text-right">
        {note ?? (
          <>
            Name, timer and data options live in <span className="text-navy">Settings</span>, top right.
          </>
        )}
      </p>
    </footer>
  );
}
