import type { MomentKind } from '../hooks/useTimer';

/** Original lines for the rotating pull-quote — unattributed, written for Folio */
export const QUOTES: string[] = [
  'Small pages, turned daily, become a book.',
  'Begin badly. Revise later. But begin.',
  'The desk is quiet; let the mind be quiet too.',
  'One paragraph at a time is still a way forward.',
  'Attention is a kind of care. Spend it here.',
  'You don’t need the whole map, only the next line.',
  'Slow is fine. Stopping is the only thing to avoid.',
  'Every hard chapter was once a blank one.',
  'The work is patient with you. Be patient with it.',
  'A closed tab is a small act of courage.',
  'Today’s effort is tomorrow’s ease.',
  'Understanding arrives quietly, usually on the third read.',
  'Keep the pencil moving; clarity follows the hand.',
  'For the next while, nothing else is asking for you.',
  'Confusion is only the first draft of knowing.',
  'Show up for the page, and the page shows up for you.',
  'A ticked box is proof you were here.',
  'Rest is part of the method, not a break from it.',
  'Learn it once, gently, and it stays.',
  'The best time was earlier. The next best is this minute.',
  'Real progress is mostly unglamorous. That’s how you know it’s real.',
  'Ask the question again, more slowly.',
  'A clear desk, a single task, a full glass of water.',
  'You are building something nobody can take from you.',
  'Mistakes are the margin notes of learning.',
  'Read it as if a friend will ask you about it tomorrow.',
  'Quiet hours compound.',
  'Hard is not the same as impossible. It is only hard.',
  'Do the next small thing, and do it well.',
  'The mind wanders; you only have to walk it back.',
  'Finish the sentence. Then the page. Then the day.',
  'There is time enough, once you stop spending it on worry.',
  'Steady beats brilliant, most days of the week.',
  'Each session is a stitch. Keep sewing.',
  'Turn the phone face down. The world will wait.',
  'Somewhere ahead, a future you is quietly grateful.',
  'Curiosity first. Everything else follows it in.',
  'A good question is worth an hour of answers.',
  'Close the loop: write down what you just learned.',
  'A little better than yesterday. That is the whole plan.',
  'Breathe out. Begin again.',
];

/** Short lines for key moments of a session */
export const MOMENT_LINES: Record<MomentKind, string[]> = {
  start: [
    'Here we go. One thing, fully.',
    'Session open. The rest can wait.',
    'Phone down, page up. Begin.',
    'The clock is running, gently. So are you.',
  ],
  half: [
    'Halfway there. Keep hold of the thread.',
    'Half done. Sit up, breathe, carry on.',
    'Past the middle — the rest runs downhill.',
  ],
  break: [
    'Break time. Look at something far away.',
    'Step away from the desk. Let it settle.',
    'A few minutes for you. Stretch your back.',
  ],
  breakEnd: [
    'Break’s over. Back to the page when you’re ready.',
    'Rested? The desk is waiting for you.',
  ],
  end: [
    'Well done. Stand up, drink some water.',
    'Session complete. That one counted.',
    'Good work. Roll your shoulders, rest your eyes.',
  ],
};

export const pick = <T,>(list: T[], seed: number): T => list[Math.abs(Math.floor(seed)) % list.length];
