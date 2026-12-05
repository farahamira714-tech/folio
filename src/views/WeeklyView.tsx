import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import type { ReviewSnapshot, WeeklyReview } from '../lib/types';
import { buildSnapshot, issueNumber, weekLabel, weekStartOf } from '../lib/weekly';
import { formatDuration, fromKey, shortDate, splitDuration } from '../lib/date';
import { edgeVar } from '../lib/palette';
import { cn, icon } from '../lib/utils';
import { Empty, PageHeader } from '../components/ui';
import { ExamMark } from '../components/Exams';

const PROMPTS: { key: 'wentWell' | 'difficult' | 'nextFocus'; label: string; placeholder: string }[] = [
  { key: 'wentWell', label: 'What went well this week?', placeholder: 'A small win counts.' },
  { key: 'difficult', label: 'What was difficult?', placeholder: 'Name it plainly — it shrinks on paper.' },
  { key: 'nextFocus', label: 'One focus for next week', placeholder: 'Just one.' },
];

export function WeeklyView({ params }: { params: URLSearchParams }) {
  const { data } = useStore();
  const current = weekStartOf();
  const asked = params.get('week');
  const archived = asked && asked !== current ? data.reviews.find((r) => r.weekStart === asked) ?? null : null;
  const weekStart = archived ? archived.weekStart : current;
  const live = buildSnapshot(data, current);
  const snapshot = archived ? archived.snapshot : live;
  const saved = data.reviews.find((r) => r.weekStart === current);
  const past = data.reviews.filter((r) => r.weekStart !== current).sort((a, b) => b.weekStart.localeCompare(a.weekStart));

  return (
    <>
      <PageHeader
        index="08"
        label={archived ? 'The Weekly Issue — from the archive' : 'The Weekly Issue'}
        vertical={`Week of ${weekLabel(weekStart)}`}
        title={
          <>
            Issue No. <em>{issueNumber(weekStart)}</em>
          </>
        }
        intro={
          <>
            <span className="num uppercase tracking-[0.08em]">Week of {weekLabel(weekStart)}</span>
            <br />
            {archived ? 'A filed issue. Read-only, as printed.' : 'Your week in numbers, and three questions to close it. Open it any day; it’s yours to file on Sunday.'}
          </>
        }
      >
        {archived && (
          <a href="#/weekly" className="btn-ghost mt-8">
            <ArrowLeft {...icon} size={14} /> Back to this week’s issue
          </a>
        )}
      </PageHeader>

      <IssueNumbers snapshot={snapshot} />

      <section aria-labelledby="reflections" className="grid grid-cols-12 gap-x-6 border-t border-navy pb-20 pt-10 md:pb-28">
        <div className="col-span-12 mb-10 md:col-span-3">
          <h2 id="reflections" className="display text-[44px]">
            The <em>editorial</em>
          </h2>
          {!archived && saved && (
            <p className="num mt-3 text-[11px] uppercase tracking-[0.08em] text-navy/70">Filed {shortDate(new Date(saved.savedAt))}</p>
          )}
        </div>
        <div className="col-span-12 md:col-span-8 md:col-start-5">
          {archived ? <ReadOnlyReflections review={archived} /> : <Reflections key={current} weekStart={current} saved={saved} live={live} />}
        </div>
      </section>

      <section aria-labelledby="past-issues" className="grid grid-cols-12 gap-x-6 border-t border-hair pb-28 pt-10">
        <h2 id="past-issues" className="display col-span-12 mb-8 text-[44px] md:col-span-3">
          Past <em>issues</em>
        </h2>
        <div className="col-span-12 md:col-span-8 md:col-start-5">
          {past.length === 0 ? (
            <Empty className="text-[20px] md:text-[24px]">No past issues yet. File this one and it starts the shelf.</Empty>
          ) : (
            <ul className="border-t border-navy">
              {past.map((r) => (
                <li key={r.weekStart} className="border-b border-hair">
                  <a
                    href={`#/weekly?week=${r.weekStart}`}
                    aria-current={r.weekStart === archived?.weekStart ? 'page' : undefined}
                    className="grid grid-cols-[72px_1fr_auto] items-baseline gap-4 py-4 transition-colors hover:bg-paper/70"
                  >
                    <span className="display text-[34px] leading-none">
                      <span className="label mr-1 align-top text-[9px]">No.</span>
                      {issueNumber(r.weekStart)}
                    </span>
                    <span className="min-w-0">
                      <span className="num block text-[11px] uppercase tracking-[0.08em] text-navy/70">{weekLabel(r.weekStart)}</span>
                      <span className="mt-1 block truncate font-serif text-[18px] italic">{r.nextFocus || r.wentWell || 'No notes'}</span>
                    </span>
                    <span className="num flex items-center gap-1 text-[11px] text-navy/70">
                      {formatDuration(r.snapshot.seconds)} <ArrowUpRight {...icon} size={12} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

function IssueNumbers({ snapshot: s }: { snapshot: ReviewSnapshot }) {
  const { h, m } = splitDuration(s.seconds);
  const max = Math.max(...s.bySubject.map((x) => x.seconds), 1);
  return (
    <section aria-label="This week in numbers" className="grid grid-cols-12 gap-x-6 gap-y-14 border-t border-navy pb-20 pt-10 md:pb-28">
      <div className="col-span-12 lg:col-span-6 lg:col-start-2">
        <p className="label mb-4">Hours studied</p>
        <p className="display text-[clamp(96px,15vw,200px)] leading-[0.8]">
          {h}
          <em className="text-[0.35em] text-navy/70">h</em> {m}
          <em className="text-[0.35em] text-navy/70">min</em>
        </p>
        <p className="num mt-4 text-[12px] uppercase tracking-[0.08em] text-navy/70">
          across {s.sessions} {s.sessions === 1 ? 'session' : 'sessions'}
        </p>
      </div>
      <dl className="col-span-12 grid grid-cols-2 gap-x-6 gap-y-10 md:col-span-8 lg:col-span-4 lg:col-start-9 lg:mt-10">
        <div>
          <dt className="label">Tasks crossed out</dt>
          <dd className="display mt-3 text-[72px] leading-none">{s.tasksDone}</dd>
        </div>
        <div>
          <dt className="label">Best streak</dt>
          <dd className="mt-3">
            <span className="display text-[72px] leading-none">{s.bestHabit?.streak ?? 0}</span>
            <span className="mt-1 block truncate font-serif text-[17px] italic text-navy/70">{s.bestHabit ? s.bestHabit.name : 'No streak yet'}</span>
          </dd>
        </div>
      </dl>

      <div className="col-span-12 md:col-span-6 lg:col-span-5 lg:col-start-2">
        <p className="label mb-5">Hours by subject</p>
        {s.bySubject.length === 0 ? (
          <p className="font-serif text-[20px] italic text-navy/70">No study time logged this week.</p>
        ) : (
          <ul className="space-y-4">
            {s.bySubject.map((x) => (
              <li key={x.name}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="flex min-w-0 items-center gap-2 font-serif text-[19px] leading-tight">
                    <span aria-hidden className={cn('h-1.5 w-1.5 shrink-0 rounded-full', !x.color && 'border border-navy/50')} style={x.color ? { background: edgeVar(x.color) } : undefined} />
                    <span className="truncate">{x.name}</span>
                  </span>
                  <span className="num shrink-0 text-[12px] text-navy/70">{formatDuration(x.seconds)}</span>
                </div>
                <div className="mt-1.5 h-px w-full bg-navy/10">
                  <div className="h-[2px] -translate-y-[0.5px]" style={{ width: `${(x.seconds / max) * 100}%`, background: x.color ? edgeVar(x.color) : 'rgb(var(--ink) / 0.4)' }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="col-span-12 md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9">
        <p className="label mb-5">On next week’s calendar</p>
        {s.examsNext.length === 0 ? (
          <p className="font-serif text-[20px] italic text-navy/70">No exams next week.</p>
        ) : (
          <ul className="border-t border-navy">
            {s.examsNext.map((x) => (
              <li key={x.title + x.date} className="flex items-baseline gap-3 border-b border-hair py-3">
                <ExamMark />
                <span className="min-w-0 flex-1 truncate text-[15px]">{x.title}</span>
                <span className="num text-[11px] uppercase text-navy/70">{shortDate(fromKey(x.date))}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Reflections({ weekStart, saved, live }: { weekStart: string; saved?: WeeklyReview; live: ReviewSnapshot }) {
  const { saveReview } = useStore();
  const [values, setValues] = useState({
    wentWell: saved?.wentWell ?? '',
    difficult: saved?.difficult ?? '',
    nextFocus: saved?.nextFocus ?? '',
  });
  const [flash, setFlash] = useState(false);
  const dirty = !saved || PROMPTS.some((p) => values[p.key] !== saved[p.key]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(false), 2400);
    return () => window.clearTimeout(t);
  }, [flash]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    saveReview({ weekStart, ...values, savedAt: new Date().toISOString(), snapshot: live });
    setFlash(true);
  };

  return (
    <form onSubmit={submit} className="space-y-10">
      {PROMPTS.map((p, i) => (
        <label key={p.key} className="block">
          <span className="flex items-baseline gap-3">
            <span className="label num">{String(i + 1).padStart(2, '0')}</span>
            <span className="font-serif text-[26px] italic leading-tight md:text-[30px]">{p.label}</span>
          </span>
          <textarea
            value={values[p.key]}
            onChange={(e) => setValues((v) => ({ ...v, [p.key]: e.target.value }))}
            rows={p.key === 'nextFocus' ? 1 : 3}
            maxLength={1200}
            placeholder={p.placeholder}
            className="field mt-3 resize-none text-[16px] leading-relaxed"
          />
        </label>
      ))}
      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" className="btn btn-solid" disabled={!dirty}>
          {saved ? 'Update this issue' : 'File this issue'}
        </button>
        <p role="status" className={cn('font-serif text-[18px] italic text-navy/70 transition-opacity duration-300', flash ? 'opacity-100' : 'opacity-0')}>
          Filed. It’s on the shelf.
        </p>
      </div>
      <p className="text-[12px] text-navy/70">Filing keeps a copy of this week’s numbers with your answers. You can update it until the week is over.</p>
    </form>
  );
}

function ReadOnlyReflections({ review }: { review: WeeklyReview }) {
  return (
    <div className="space-y-10">
      {PROMPTS.map((p, i) => (
        <div key={p.key}>
          <p className="flex items-baseline gap-3">
            <span className="label num">{String(i + 1).padStart(2, '0')}</span>
            <span className="label">{p.label}</span>
          </p>
          <blockquote className="mt-3 border-l border-terra pl-5 font-serif text-[24px] italic leading-snug md:text-[28px]">
            {review[p.key] || <span className="text-navy/70">Left blank.</span>}
          </blockquote>
        </div>
      ))}
      <p className="num text-[11px] uppercase tracking-[0.08em] text-navy/70">Filed {shortDate(new Date(review.savedAt))}</p>
    </div>
  );
}
