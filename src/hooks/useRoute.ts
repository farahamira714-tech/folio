import { useEffect, useState } from 'react';

export type Route = 'today' | 'planner' | 'tasks' | 'habits' | 'study' | 'exams' | 'weekly';
export const ROUTES: { route: Route; label: string }[] = [
  { route: 'today', label: 'Today' },
  { route: 'planner', label: 'Planner' },
  { route: 'tasks', label: 'Tasks' },
  { route: 'habits', label: 'Habits' },
  { route: 'study', label: 'Study' },
  { route: 'exams', label: 'Exams' },
  { route: 'weekly', label: 'Weekly' },
];

function parse(): { route: Route; params: URLSearchParams } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [rawPath, query = ''] = raw.split('?');
  // The old Focus page is now part of Study
  const path = rawPath === 'focus' ? 'study' : rawPath;
  const route = (ROUTES.some((r) => r.route === path) ? path : 'today') as Route;
  return { route, params: new URLSearchParams(query) };
}

/** Tiny hash router: #/planner?view=day&date=2026-12-05 */
export function useRoute() {
  const [state, setState] = useState(parse);
  useEffect(() => {
    const onChange = () => setState(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return state;
}

export const navigate = (route: Route, params?: Record<string, string>) => {
  const q = params ? `?${new URLSearchParams(params).toString()}` : '';
  window.location.hash = `#/${route}${q}`;
};
