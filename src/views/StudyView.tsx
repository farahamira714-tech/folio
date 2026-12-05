import { useEffect, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import { PageHeader, Section, VerticalText } from '../components/ui';
import { StudyTimer } from '../components/StudyTimer';
import { QuoteBlock } from '../components/QuoteBlock';
import { SessionLog, useSessionStats } from '../components/SessionLog';
import { AddVideo, VideoChips, VideoPlayer, VideoShelf } from '../components/StudyVideos';
import { Soundscape } from '../components/Soundscape';

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(el.tagName));

export function StudyView() {
  const timer = useTimer();
  const { todays } = useSessionStats();
  const [playing, setPlaying] = useState<string | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const sessionNo = String(todays.length + 1).padStart(2, '0');

  // Space = start / pause, unless the reader is typing or on a control that Space already activates
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      timer.toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [timer]);

  const play = (id: string) => {
    setPlaying(id);
    requestAnimationFrame(() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  return (
    <>
      <PageHeader
        index="05"
        label="Study with me"
        vertical="Desk hours — kept honestly"
        title={
          <>
            Study, <em>with me</em>.
          </>
        }
        intro="A clock, a quiet voice and some company if you want it. Press Space to start or pause; finished sessions go straight into your log."
      />

      {/* ------------------------------------------------ TIMER + COMPANION */}
      <section aria-label="Timer" className="relative border-t border-navy pb-20 pt-10 md:pb-28 md:pl-16 md:pt-14">
        <div aria-hidden className="absolute bottom-10 left-0 top-10 hidden w-10 justify-center border-r border-hair md:flex">
          <VerticalText className="label sticky top-24 self-start">Study session — No. {sessionNo}</VerticalText>
        </div>
        <div className="grid grid-cols-12 gap-x-6 gap-y-16">
          <div className="col-span-12 lg:col-span-7">
            <StudyTimer size="lg" />
          </div>
          <div className="col-span-12 space-y-16 md:col-span-9 md:col-start-3 lg:col-span-4 lg:col-start-9 lg:mt-24">
            {playing && (
              <div ref={playerRef}>
                <VideoPlayer id={playing} onClose={() => setPlaying(null)} />
              </div>
            )}
            <QuoteBlock className="pt-8" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ SOUNDSCAPE */}
      <Section
        index="5.1"
        label="Soundscape"
        vertical="Ambient sound — mix your own"
        title={
          <>
            The <em>room</em> tone.
          </>
        }
        aside={
          <p className="max-w-xs text-[13px] leading-relaxed text-navy/70 lg:ml-auto">
            Layer a few sounds and set each one’s level. The mix keeps playing while you move around the app.
          </p>
        }
      >
        <div className="grid grid-cols-12 gap-x-6">
          <div className="col-span-12 lg:col-span-8 lg:col-start-2">
            <Soundscape />
          </div>
        </div>
      </Section>

      {/* ------------------------------------------------ LOG */}
      <Section
        index="5.2"
        label="Session log"
        vertical="Hours at the desk"
        title={
          <>
            The <em>log</em>.
          </>
        }
        aside={<p className="max-w-xs text-[13px] leading-relaxed text-navy/70 lg:ml-auto">These hours also count towards the weekly numbers on your dashboard.</p>}
      >
        <SessionLog />
      </Section>

      {/* ------------------------------------------------ VIDEOS */}
      <Section
        index="5.3"
        label="Watch & study"
        vertical="Study-with-me companions"
        title={
          <>
            Watch &amp; <em>study</em>.
          </>
        }
      >
        <div className="mb-16 grid grid-cols-12 gap-x-6 gap-y-10">
          <div className="col-span-12 lg:col-span-6">
            <p className="label mb-4">Find a companion on YouTube</p>
            <VideoChips />
          </div>
          <div className="col-span-12 md:col-span-9 lg:col-span-5 lg:col-start-8 lg:mt-8">
            <AddVideo />
          </div>
        </div>
        <VideoShelf playing={playing} onPlay={play} />
      </Section>
    </>
  );
}
