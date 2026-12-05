import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTimer } from '../hooks/useTimer';
import { QUOTES } from '../lib/motivation';
import { cn, icon } from '../lib/utils';

/** Rotating pull-quote: changes when a session starts, or on ↻ */
export function QuoteBlock({ className }: { className?: string }) {
  const { moment } = useTimer();
  const [index, setIndex] = useState(() => Math.floor(Math.random() * QUOTES.length));
  const [visible, setVisible] = useState(true);
  const timer = useRef<number>();

  const next = () => {
    setVisible(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setIndex((i) => (i + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length);
      setVisible(true);
    }, 350);
  };

  useEffect(() => {
    if (moment?.kind === 'start') next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <figure className={cn('relative', className)}>
      <span aria-hidden className="display absolute -left-1 -top-10 select-none text-[120px] leading-none text-terra/80">
        “
      </span>
      <blockquote
        aria-live="polite"
        className={cn(
          'relative font-serif text-[34px] italic leading-[1.05] tracking-[-0.01em] transition-opacity duration-300 md:text-[40px]',
          visible ? 'opacity-100' : 'opacity-0',
        )}
      >
        {QUOTES[index]}
      </blockquote>
      <figcaption className="mt-6 flex items-center justify-between border-t border-navy pt-3">
        <span className="label">
          Words for the desk · <span className="num">{String(index + 1).padStart(2, '0')}</span>/<span className="num">{QUOTES.length}</span>
        </span>
        <button type="button" onClick={next} aria-label="Show another line" title="Another line" className="p-1.5 text-navy/70 transition-colors hover:text-navy">
          <RefreshCw {...icon} size={15} />
        </button>
      </figcaption>
    </figure>
  );
}
