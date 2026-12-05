import { useState } from 'react';
import { Plus, Repeat2 } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { useNow } from '../hooks/useNow';
import { eventsOn, isDoneOn } from '../lib/events';
import { todayKey, toMinutes } from '../lib/date';
import { cn, icon } from '../lib/utils';
import { Checkbox, Empty, Strike, Tag } from './ui';
import { EventModal, type EventDraft } from './EventModal';
import { SubjectTag } from './Subject';
import { colorAttrs, useColorMenus } from './ColorMenu';
import { resolveColor } from '../lib/palette';

export function TodayTimeline() {
  const { data, toggleEventDone, updateEvent } = useStore();
  const colorMenu = useColorMenus();
  const now = useNow(30_000);
  const today = todayKey();
  const items = eventsOn(data.events, today);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const done = items.filter((e) => isDoneOn(e, today)).length;

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <p className="label">
          <span className="num text-navy">{done}</span> of <span className="num text-navy">{items.length}</span> blocks kept
        </p>
        <button type="button" className="btn-ghost" onClick={() => setDraft({ date: today, start: '09:00', end: '10:00' })}>
          <Plus {...icon} size={14} /> Add a block
        </button>
      </div>

      {items.length === 0 ? (
        <div className="border-t border-navy py-12">
          <Empty>Nothing planned yet.</Empty>
          <button type="button" className="btn mt-6" onClick={() => setDraft({ date: today, start: '09:00', end: '10:00' })}>
            <Plus {...icon} size={14} /> Add a block
          </button>
        </div>
      ) : (
        <ol className="border-t border-navy">
          {items.map((e) => {
            const isDone = isDoneOn(e, today);
            const current = nowMin >= toMinutes(e.start) && nowMin < toMinutes(e.end);
            const past = nowMin >= toMinutes(e.end);
            const c = colorAttrs(resolveColor(e.color, e.subjectId, data.subjects));
            return (
              <li
                key={e.id}
                {...colorMenu(e.title, e.color, (v) => updateEvent(e.id, { color: v })).bind}
                style={c.style}
                className={cn(
                  'group relative grid grid-cols-[60px_1fr_auto] items-start gap-4 border-b border-hair py-4 transition-colors duration-200 md:grid-cols-[96px_1fr_auto] md:gap-6',
                  current && 'bg-paper',
                  c.className && cn(c.className, 'mb-px px-3'),
                )}
              >
                {current && <span aria-hidden className="absolute -left-3 bottom-3 top-3 w-[2px] bg-terra md:-left-5" />}
                <div className="num pt-1 text-[13px] leading-tight">
                  <span className={cn(current ? 'text-terra' : 'text-navy')}>{e.start}</span>
                  <span className="block text-[11px] text-navy/70">{e.end}</span>
                </div>
                <div className="min-w-0">
                  <button type="button" onClick={() => setDraft(e)} className="text-left">
                    <Strike done={isDone} className={cn('text-[17px] leading-snug md:text-[19px]', past && !isDone && 'text-navy/70')}>
                      {e.title}
                    </Strike>
                  </button>
                  <div className="mt-1.5 flex items-center gap-3">
                    <Tag category={e.category} />
                    <SubjectTag id={e.subjectId} />
                    {e.repeat !== 'none' && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-navy/70">
                        <Repeat2 {...icon} size={12} /> {e.repeat}
                      </span>
                    )}
                    {current && <span className="label text-[10px] text-terra">Now</span>}
                  </div>
                </div>
                <Checkbox checked={isDone} onChange={() => toggleEventDone(e.id, today)} label={`${e.start} ${e.title} — done`} className="mt-1" />
              </li>
            );
          })}
        </ol>
      )}
      <EventModal draft={draft} onClose={() => setDraft(null)} />
    </div>
  );
}
