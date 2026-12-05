import { useEffect, useRef, useState } from 'react';
import { useStore } from './useStore';
import type { ThemeChoice } from '../lib/types';

const query = () => window.matchMedia('(prefers-color-scheme: dark)');

/** The edition actually shown: the saved choice, or the system preference for 'system' */
export function useEdition(): { night: boolean; choice: ThemeChoice } {
  const { data } = useStore();
  const choice = data.settings.theme;
  const [systemNight, setSystemNight] = useState(() => query().matches);
  useEffect(() => {
    const mq = query();
    const on = (e: MediaQueryListEvent) => setSystemNight(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return { night: choice === 'night' || (choice === 'system' && systemNight), choice };
}

/** Applies the edition to <html>, with a brief 300ms colour transition when it changes */
export function useApplyEdition() {
  const { night } = useEdition();
  const first = useRef(true);
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      root.classList.toggle('dark', night);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#141F38' : '#F5F1E8');
    };
    if (first.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      first.current = false;
      apply();
      return;
    }
    root.classList.add('theme-switching');
    apply();
    const t = window.setTimeout(() => root.classList.remove('theme-switching'), 320);
    return () => window.clearTimeout(t);
  }, [night]);
}
