import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { MONTHS, WEEKDAYS, dotDate, isoWeek, weekdayIndex } from '../lib/date';
import { icon } from '../lib/utils';
import { Kicker, VerticalText } from './ui';
import { Colophon } from './Colophon';
import { GUIDES } from '../guides/catalog';
import { GuideList } from '../guides/GuideList';

export const NAME_MAX = 40;

/** First visit: a single editorial page that asks for a name */
export function Welcome() {
  const { updateSettings } = useStore();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const now = new Date();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = name.trim();
    if (!v) {
      setError('A first name, a nickname, an initial — anything will do.');
      return;
    }
    updateSettings({ name: v.slice(0, NAME_MAX) });
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1440px] flex-col px-4 sm:px-8 lg:px-14">
      <header className="flex items-end justify-between gap-4 border-b border-navy pb-3 pt-5 md:pb-4 md:pt-8">
        <p className="display text-[44px] leading-[0.8] md:text-[68px]">
          Folio<span className="text-terra">.</span>
        </p>
        <p className="label hidden pb-1 sm:block">
          No. <span className="num">{isoWeek(now)}</span> — {MONTHS[now.getMonth()]} <span className="num">{now.getFullYear()}</span>
        </p>
        <p className="num pb-0.5 text-[11px] text-navy/70">{dotDate(now)}</p>
      </header>

      <main className="relative grid min-h-[calc(100dvh-5rem)] flex-1 grid-cols-12 content-center gap-x-6 py-16 md:min-h-[calc(100dvh-7rem)] md:py-24">
        <div aria-hidden className="absolute right-0 top-16 hidden lg:block">
          <VerticalText className="num text-[11px] tracking-[0.32em] text-navy/70">
            First issue — {WEEKDAYS[weekdayIndex(now)].toUpperCase()}
          </VerticalText>
        </div>

        <div className="col-span-12 animate-rise lg:col-span-10 lg:col-start-2">
          <Kicker index="00" className="mb-8">
            Welcome
          </Kicker>
          <h1 id="welcome-title" className="display text-[clamp(56px,10.5vw,148px)]">
            What should we <em>call</em> you?
          </h1>
        </div>

        <form
          onSubmit={submit}
          aria-labelledby="welcome-title"
          noValidate
          className="col-span-12 mt-14 animate-rise [animation-delay:120ms] md:col-span-7 md:col-start-2 lg:col-span-5 lg:col-start-2 lg:mt-20"
        >
          <label htmlFor="welcome-name" className="label mb-2 block">
            Your name
          </label>
          <div className="flex items-end gap-4">
            <input
              id="welcome-name"
              autoFocus
              autoComplete="given-name"
              maxLength={NAME_MAX}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Type it here"
              aria-invalid={!!error}
              aria-describedby={error ? 'welcome-error' : 'welcome-note'}
              className="field font-serif text-[34px] italic md:text-[44px]"
            />
            <button type="submit" className="btn btn-solid mb-1 shrink-0">
              Begin <ArrowRight {...icon} size={14} />
            </button>
          </div>
          {error ? (
            <p id="welcome-error" role="alert" className="mt-3 text-[12px] text-terra">
              {error}
            </p>
          ) : (
            <p id="welcome-note" className="mt-3 text-[12px] text-navy/70">
              Used only for the greeting. It stays in this browser and can be changed later in Settings.
            </p>
          )}
        </form>

        <p className="col-span-12 mt-14 max-w-[30ch] font-serif text-[22px] italic leading-snug text-navy/70 md:col-span-4 md:col-start-9 md:mt-32">
          A planner, a to-do list and a habit ledger — set like a magazine, kept like a notebook.
        </p>
      </main>

      {/* Below the fold: what Folio is, and the guides. Also the text search engines read (pre-rendered). */}
      <section aria-labelledby="inside-title" className="grid grid-cols-12 gap-x-6 gap-y-12 border-t border-navy py-16 md:py-24">
        <div className="col-span-12 md:col-span-5">
          <Kicker index="01" className="mb-8">
            Inside every issue
          </Kicker>
          <h2 id="inside-title" className="display text-[clamp(40px,5.4vw,76px)]">
            A calm study planner, set like a <em>magazine</em>.
          </h2>
          <p className="mt-6 max-w-[42ch] text-[15px] leading-relaxed text-navy/80">
            Free, with no account to create. Your plans, notes and timers stay in your own browser and never leave the page.
          </p>
        </div>
        <dl className="col-span-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 md:col-span-6 md:col-start-7 md:pt-3">
          {FEATURES.map(([term, text]) => (
            <div key={term} className="border-t border-hair pt-4">
              <dt className="display text-[26px]">{term}</dt>
              <dd className="mt-2 text-[13px] leading-relaxed text-navy/70">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {GUIDES.length > 0 && (
        <section aria-labelledby="guides-title" className="grid grid-cols-12 gap-x-6 gap-y-10 border-t border-navy py-16 md:py-24">
          <div className="col-span-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <Kicker index="02" className="mb-8">
                Guides
              </Kicker>
              <h2 id="guides-title" className="display text-[clamp(40px,5.4vw,76px)]">
                Notes on studying <em>well</em>.
              </h2>
            </div>
            <a href="/guides" className="btn min-h-[44px]">
              All guides <ArrowRight {...icon} size={14} />
            </a>
          </div>
          <div className="col-span-12">
            <GuideList guides={GUIDES.slice(0, 3)} />
          </div>
        </section>
      )}

      <Colophon note="Once you begin, name, timer and data options live in Settings, top right." />
    </div>
  );
}

const FEATURES: [string, string][] = [
  ['Today', 'Your day on one page: a focus line, the timeline, the short list and a study timer.'],
  ['Planner', 'One calendar in day, week, month and year views, with every exam marked.'],
  ['Tasks & habits', 'A short, weighted to-do list and a habit ledger that keeps your streaks.'],
  ['Study', 'A Pomodoro timer, focus mode, soft background sounds and a study-with-me player.'],
  ['Exams', 'Countdowns on the dashboard and a page for every paper still to sit.'],
  ['Weekly & Year Issues', 'Your week in numbers every Sunday, and your study year every December.'],
];
