import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { icon } from '../lib/utils';
import { Colophon } from '../components/Colophon';
import { Kicker } from '../components/ui';
import { GUIDES, guideNumber, longDay, type Guide } from './catalog';
import { GuideList } from './GuideList';
import type { Rendered } from './render';

/* These components are rendered to static HTML at build time (no React in the browser).
   The edition toggle and the share button are wired by a small inline script (entry-server). */

function EditionSwitch() {
  return (
    <div role="group" aria-label="Edition" className="label flex items-center gap-1.5 text-[10px]">
      <button type="button" data-edition="day" aria-pressed="true" className="edition-btn min-h-[44px] uppercase">
        Day<span className="hidden sm:inline"> edition</span>
      </button>
      <span aria-hidden className="text-navy/30">
        /
      </span>
      <button type="button" data-edition="night" aria-pressed="false" className="edition-btn min-h-[44px] uppercase">
        Night<span className="hidden sm:inline"> edition</span>
      </button>
    </div>
  );
}

function GuideShell({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1440px] flex-col px-4 sm:px-8 lg:px-14">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[80] -translate-y-24 bg-navy px-4 py-2 text-[12px] uppercase tracking-[0.2em] text-cream transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="flex items-end justify-between gap-4 border-b border-navy pb-3 pt-5 md:pb-4 md:pt-8">
        <div className="flex items-end gap-5">
          <a href="/" className="display text-[44px] leading-[0.8] transition-opacity hover:opacity-80 md:text-[68px]" aria-label="Folio — open the app">
            Folio<span className="text-terra">.</span>
          </a>
          <a href="/guides" className="label hidden pb-1 transition-colors hover:text-navy sm:block">
            {label}
          </a>
        </div>
        <div className="flex items-center gap-5 pb-0.5">
          <EditionSwitch />
          <a href="/" className="btn hidden min-h-[44px] sm:inline-flex">
            Open Folio <ArrowRight {...icon} size={14} />
          </a>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Colophon
        staticMarkup
        note={
          <>
            Folio is a free study planner that keeps everything in your browser.{' '}
            <a href="/" className="link-underline text-navy">
              Open the app
            </a>
            .
          </>
        }
      />
    </div>
  );
}

export function GuidesIndexPage() {
  return (
    <GuideShell label="Guides">
      <section aria-labelledby="guides-title" className="grid grid-cols-12 gap-x-6 gap-y-8 pb-12 pt-14 md:pb-20 md:pt-24">
        <div className="col-span-12 lg:col-span-8">
          <Kicker index="G" className="mb-8">
            The guides
          </Kicker>
          <h1 id="guides-title" className="display text-[clamp(52px,9vw,128px)]">
            Notes on studying <em>well</em>.
          </h1>
        </div>
        <p className="col-span-12 max-w-[34ch] self-end font-serif text-[22px] italic leading-snug text-navy/80 md:col-span-6 md:col-start-7 lg:col-span-4 lg:col-start-9 lg:text-[24px]">
          Short, practical pieces on focus, exams, habits and planning. Each one ends with the part of Folio that puts it to work.
        </p>
      </section>
      <section aria-label="All guides" className="pb-20 md:pb-28">
        <GuideList headingLevel={2} />
      </section>
    </GuideShell>
  );
}

export function GuideArticlePage({ guide: g, rendered }: { guide: Guide; rendered: Rendered }) {
  const others = GUIDES.filter((x) => x.slug !== g.slug);
  const i = GUIDES.findIndex((x) => x.slug === g.slug);
  const more = [...others.slice(i), ...others.slice(0, i)].slice(0, 3);
  return (
    <GuideShell label="Guides">
      <article aria-labelledby="guide-title">
        <header className="grid grid-cols-12 gap-x-6 gap-y-8 pb-12 pt-10 md:pb-16 md:pt-16">
          <nav aria-label="Breadcrumb" className="col-span-12">
            <a href="/guides" className="btn-ghost min-h-[44px]">
              <ArrowLeft {...icon} size={14} /> All guides
            </a>
          </nav>
          <div className="col-span-12 lg:col-span-10">
            <Kicker index={guideNumber(g)} className="mb-8">
              {g.kicker}
            </Kicker>
            <h1 id="guide-title" className="display text-[clamp(44px,7.4vw,112px)] [text-wrap:balance]">
              {g.title}
            </h1>
          </div>
          <p className="col-span-12 max-w-[38ch] font-serif text-[22px] italic leading-snug text-navy/85 md:col-span-7 md:text-[27px]">
            {g.intro}
          </p>
          <dl className="col-span-12 grid grid-cols-2 gap-x-6 gap-y-4 self-end border-t border-navy pt-4 md:col-span-4 md:col-start-9">
            <div>
              <dt className="label">Reading time</dt>
              <dd className="num mt-1.5 text-[13px]">{g.minutes} minutes</dd>
            </div>
            <div>
              <dt className="label">{g.updated !== g.date ? 'Updated' : 'Published'}</dt>
              <dd className="num mt-1.5 text-[13px]">
                <time dateTime={g.updated}>{longDay(g.updated)}</time>
              </dd>
            </div>
          </dl>
        </header>

        <div className="grid grid-cols-12 gap-x-6 border-t border-hair pt-12 md:pt-16">
          {rendered.sections.length > 1 && (
            <aside className="col-span-12 mb-10 lg:col-span-3 lg:mb-0">
              <nav aria-label="In this guide" className="lg:sticky lg:top-8">
                <p className="label mb-4">In this guide</p>
                <ol className="space-y-1 border-l border-hair">
                  {rendered.sections.map((s, n) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        className="-ml-px flex min-h-[36px] items-baseline gap-3 border-l border-transparent py-1.5 pl-4 text-[13px] leading-snug text-navy/70 transition-colors hover:border-terra hover:text-navy"
                      >
                        <span className="num text-[11px] text-terra">{String(n + 1).padStart(2, '0')}</span>
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </aside>
          )}
          <div className="guide-prose col-span-12 lg:col-span-7 lg:col-start-5" dangerouslySetInnerHTML={{ __html: rendered.html }} />
        </div>

        <aside aria-labelledby="cta-title" className="mt-16 grid grid-cols-12 gap-x-6 md:mt-24">
          <div className="col-span-12 border border-navy bg-paper p-7 md:p-10 lg:col-span-8 lg:col-start-5">
            <Kicker className="mb-5">Put it to work</Kicker>
            <h2 id="cta-title" className="display text-[clamp(34px,4.4vw,52px)]">
              {g.ctaLabel}
              <span className="text-terra">.</span>
            </h2>
            <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-navy/80">{g.ctaText}</p>
            <p className="mt-3 text-[12px] text-navy/70">Free, no account needed. Everything stays in your browser.</p>
            <a href={g.ctaHref} className="btn btn-solid mt-7 min-h-[44px]">
              {g.ctaLabel} in Folio <ArrowRight {...icon} size={14} />
            </a>
          </div>
        </aside>
      </article>

      {more.length > 0 && (
        <section aria-labelledby="more-title" className="pb-20 pt-20 md:pb-28 md:pt-28">
          <div className="mb-8 flex items-end justify-between gap-6">
            <h2 id="more-title" className="display text-[clamp(36px,5vw,64px)]">
              Keep <em>reading</em>.
            </h2>
            <a href="/guides" className="btn-ghost min-h-[44px] shrink-0">
              All guides <ArrowRight {...icon} size={14} />
            </a>
          </div>
          <GuideList guides={more} />
        </section>
      )}
    </GuideShell>
  );
}
