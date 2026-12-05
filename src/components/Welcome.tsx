import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { MONTHS, WEEKDAYS, dotDate, isoWeek, weekdayIndex } from '../lib/date';
import { icon } from '../lib/utils';
import { Kicker, VerticalText } from './ui';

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

      <main className="relative grid flex-1 grid-cols-12 content-center gap-x-6 py-16 md:py-24">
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
    </div>
  );
}
