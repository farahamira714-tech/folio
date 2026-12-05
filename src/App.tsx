import { useEffect, useRef } from 'react';
import { StoreProvider, useStore } from './hooks/useStore';
import { TimerProvider } from './hooks/useTimer';
import { useRoute } from './hooks/useRoute';
import { MONTHS } from './lib/date';
import { Masthead } from './components/Masthead';
import { VerticalText } from './components/ui';
import { Welcome } from './components/Welcome';
import { ColorMenuProvider } from './components/ColorMenu';
import { useApplyEdition } from './hooks/useTheme';
import { SoundProvider } from './hooks/useSound';
import { FocusMode } from './components/FocusMode';
import { YearIssueHost } from './components/YearIssue';
import { MusicProvider } from './hooks/useMusic';
import { FocusMusicToggle, MiniPlayer, MusicPanel } from './components/Music';
import { TodayView } from './views/TodayView';
import { PlannerView } from './views/PlannerView';
import { TasksView } from './views/TasksView';
import { HabitsView } from './views/HabitsView';
import { StudyView } from './views/StudyView';
import { ExamsView } from './views/ExamsView';
import { WeeklyView } from './views/WeeklyView';

export default function App() {
  return (
    <StoreProvider>
      <TimerProvider>
        <SoundProvider>
          <MusicProvider>
            <ColorMenuProvider>
              <Shell />
            </ColorMenuProvider>
          </MusicProvider>
        </SoundProvider>
      </TimerProvider>
    </StoreProvider>
  );
}

function Shell() {
  const { data } = useStore();
  const style = data.settings.colorStyle;
  useApplyEdition();
  useEffect(() => {
    document.documentElement.dataset.colorStyle = style;
  }, [style]);
  // First visit (or no name saved yet): ask for a name before showing the issue
  if (!data.settings.name.trim()) return <Welcome />;
  return <Issue />;
}

function Issue() {
  const { route, params } = useRoute();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  const now = new Date();

  // On page change: scroll to top and move focus to the page for screen readers
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    // Respect a field the new page already focused (e.g. the empty Tasks quick-add)
    if (!mainRef.current?.contains(document.activeElement) || document.activeElement === mainRef.current) {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [route]);

  return (
    <>
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
        className="fixed left-4 top-4 z-[80] -translate-y-24 bg-navy px-4 py-2 text-[12px] uppercase tracking-[0.2em] text-cream transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>

      {/* Month along the right edge of the screen */}
      <div aria-hidden className="pointer-events-none fixed bottom-0 right-0 top-0 z-10 hidden w-16 items-center justify-center border-l border-hair xl:flex">
        <VerticalText className="font-serif text-[26px] italic tracking-[0.02em] text-navy/70">
          {MONTHS[now.getMonth()]} <span className="num not-italic text-[11px] tracking-[0.3em]">— {now.getFullYear()}</span>
        </VerticalText>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-14 xl:pr-28">
        <Masthead route={route} />
        <main id="main" ref={mainRef} tabIndex={-1} className="outline-none" key={route}>
          <div className="animate-fade">
            {route === 'today' && <TodayView />}
            {route === 'planner' && <PlannerView params={params} />}
            {route === 'tasks' && <TasksView />}
            {route === 'habits' && <HabitsView />}
            {route === 'study' && <StudyView />}
            {route === 'exams' && <ExamsView />}
            {route === 'weekly' && <WeeklyView params={params} />}
          </div>
        </main>
        <Colophon />
      </div>

      {/* Global overlays live outside the routed page, so they survive navigation */}
      <FocusMode extraControls={<FocusMusicToggle />} />
      <YearIssueHost />
      <MusicPanel />
      <MiniPlayer />
    </>
  );
}

function Colophon() {
  return (
    <footer className="grid grid-cols-12 gap-x-6 gap-y-6 border-t border-navy py-10 md:py-14">
      <p className="display col-span-12 text-[40px] md:col-span-4">
        Folio<span className="text-terra">.</span>
      </p>
      <p className="col-span-12 max-w-sm text-[12px] leading-relaxed text-navy/70 md:col-span-4">
        Set in Instrument Serif, Inter Tight and JetBrains Mono. Everything you write stays in this browser — nothing leaves the page.
      </p>
      <p className="col-span-12 text-[12px] leading-relaxed text-navy/70 md:col-span-4 md:text-right">
        Name, timer and data options live in <span className="text-navy">Settings</span>, top right.
      </p>
    </footer>
  );
}
