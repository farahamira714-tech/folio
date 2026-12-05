import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { useNow } from '../hooks/useNow';
import { WEEKDAYS, clock, dotDate, greetingWord, isoWeek, longDate, pad, todayKey, weekdayIndex } from '../lib/date';
import { icon } from '../lib/utils';
import { EditableText, Kicker, Section, VerticalText } from '../components/ui';
import { TodayTimeline } from '../components/TodayTimeline';
import { WeeklyStats } from '../components/WeeklyStats';
import { HabitTable } from '../components/HabitTable';
import { TaskList } from '../components/TaskList';
import { StudyTimer } from '../components/StudyTimer';
import { Notices } from '../components/Notices';
import { SubjectWeek } from '../components/Subject';
import { ExamCountdownBlock } from '../components/Exams';

export function TodayView() {
  const { data, updateSettings } = useStore();
  const now = useNow(1000);
  const week = isoWeek(now);
  const today = todayKey();
  const focusLine = data.settings.focusLineDate === today ? data.settings.focusLine : '';

  return (
    <>
      {/* ------------------------------------------------ HERO */}
      <section aria-labelledby="hero-title" className="relative pb-20 pt-12 md:pb-28 md:pt-20">
        <div aria-hidden className="absolute right-0 top-14 hidden lg:block">
          <VerticalText className="num text-[11px] tracking-[0.32em] text-navy/70">
            {dotDate(now)} — {WEEKDAYS[weekdayIndex(now)].toUpperCase()}
          </VerticalText>
        </div>

        <div className="grid grid-cols-12 gap-x-6">
          <div className="col-span-12 lg:col-span-10 lg:col-start-2">
            <Kicker index="01" className="mb-6 md:mb-8">
              Today · {longDate(now)}
            </Kicker>
            <h1 id="hero-title" className="display text-[clamp(60px,11.5vw,156px)]">
              Good <em>{greetingWord(now.getHours())}</em>,
              <br />
              <EditableText
                value={data.settings.name}
                onSave={(v) => v && updateSettings({ name: v })}
                label="Your name"
                showIcon={false}
                suffix={<span className="text-terra">.</span>}
                className="display decoration-terra/50 decoration-1 underline-offset-[0.12em] hover:underline"
                inputClassName="display max-w-[8ch] border-b text-[clamp(60px,11.5vw,156px)] leading-none"
              />
            </h1>
          </div>

          <div className="col-span-12 mt-14 md:col-span-6 lg:col-span-4 lg:col-start-2 lg:mt-20">
            <p className="label mb-4">Today’s focus</p>
            <EditableText
              value={focusLine}
              onSave={(v) => updateSettings({ focusLine: v, focusLineDate: today })}
              label="Today's focus"
              placeholder="One sentence for the day. Click to write it."
              className="font-serif text-[26px] italic leading-[1.15] md:text-[30px]"
              inputClassName="font-serif text-[22px] italic"
            />
          </div>

          <div className="col-span-12 mt-12 md:col-span-5 md:col-start-8 md:mt-28 lg:col-span-4 lg:col-start-8 lg:mt-36">
            <div className="border-l border-navy pl-6">
              <p className="label mb-3">Local time</p>
              <p className="num text-[64px] font-light leading-none tracking-[-0.05em] md:text-[84px]">
                {clock(now)}
                <span className="ml-1 align-top text-[0.3em] tracking-normal text-navy/70">{pad(now.getSeconds())}</span>
              </p>
              <p className="num mt-3 text-[11px] uppercase tracking-[0.2em] text-navy/70">
                Week {week} · Day {weekdayIndex(now) + 1}/7
              </p>
            </div>
          </div>
        </div>
      </section>

      <Notices />

      {/* ------------------------------------------------ TIMELINE + STATS */}
      <Section
        index="02"
        label="Timeline"
        vertical={`Daily planner — Vol. ${week}`}
        title={
          <>
            Hour by <em>hour</em>.
          </>
        }
        aside={
          <a href="#/planner" className="btn-ghost">
            Open the planner <ArrowUpRight {...icon} size={14} />
          </a>
        }
      >
        <div className="grid grid-cols-12 gap-x-6 gap-y-12">
          <div className="col-span-12 lg:col-span-7">
            <TodayTimeline />
          </div>
          <aside className="col-span-12 md:col-span-8 md:col-start-3 lg:col-span-4 lg:col-start-9 lg:mt-24" aria-labelledby="stats-title">
            <div className="card relative p-7 shadow-soft md:p-9 lg:-ml-10">
              <p className="label mb-1">This week</p>
              <h3 id="stats-title" className="display mb-8 text-[40px]">
                In <em>numbers</em>
              </h3>
              <WeeklyStats />
              {data.subjects.length > 0 && (
                <div className="mt-10 border-t border-hair pt-6">
                  <p className="label mb-5">This week by subject</p>
                  <SubjectWeek />
                </div>
              )}
            </div>
          </aside>
        </div>
      </Section>

      {/* ------------------------------------------------ EXAMS */}
      <Section
        index="07"
        label="Exams"
        vertical="Countdown — mark the dates"
        title={
          <>
            The <em>countdown</em>.
          </>
        }
      >
        <div className="lg:pl-[8.33%]">
          <ExamCountdownBlock />
        </div>
      </Section>

      {/* ------------------------------------------------ HABITS (centerpiece) */}
      <Section
        index="03"
        label="Habits"
        vertical="Habit ledger — kept daily"
        title={
          <>
            Habits, <em>daily</em>.
          </>
        }
        aside={
          <p className="max-w-xs text-[13px] leading-relaxed text-navy/70 lg:ml-auto">
            Small things, kept on purpose. Today’s column is marked in terracotta; a streak turns warm when it’s kept today.
          </p>
        }
      >
        <HabitTable />
      </Section>

      {/* ------------------------------------------------ TASKS + FOCUS */}
      <Section
        index="04"
        label="Tasks & focus"
        vertical="To do, in order of weight"
        title={
          <>
            The short <em>list</em>.
          </>
        }
      >
        <div className="grid grid-cols-12 gap-x-6 gap-y-14">
          <div className="col-span-12 lg:col-span-6 lg:col-start-2">
            <TaskList limit={6} />
          </div>
          <div className="col-span-12 md:col-span-9 md:col-start-4 lg:col-span-4 lg:col-start-9 lg:-mt-36">
            <div className="card lift p-7 shadow-soft md:p-9">
              <p className="label mb-1">05 / Study</p>
              <h3 className="display mb-6 text-[40px]">
                One thing, <em>slowly</em>
              </h3>
              <StudyTimer size="compact" />
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
