import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useStore } from './useStore';
import type { Playlist } from '../lib/types';

export type Corner = 'br' | 'bl' | 'tr' | 'tl';
const UI_KEY = 'folio:music-ui';

interface MusicApi {
  current: Playlist | null;
  panelOpen: boolean;
  collapsed: boolean;
  corner: Corner;
  /** focus mode hides the player unless the reader peeks at it */
  inFocus: boolean;
  peek: boolean;
  play(id: string): void;
  stop(): void;
  openPanel(): void;
  closePanel(): void;
  setCollapsed(v: boolean): void;
  setCorner(c: Corner): void;
  setInFocus(v: boolean): void;
  setPeek(v: boolean): void;
}

const Ctx = createContext<MusicApi | null>(null);

function readUi(): { id: string | null; collapsed: boolean; corner: Corner } {
  try {
    const v = JSON.parse(localStorage.getItem(UI_KEY) ?? '{}');
    return { id: v.id ?? null, collapsed: !!v.collapsed, corner: (['br', 'bl', 'tr', 'tl'] as Corner[]).includes(v.corner) ? v.corner : 'br' };
  } catch {
    return { id: null, collapsed: false, corner: 'br' };
  }
}

/** Mounted above the router: the player is never re-created when the page changes */
export function MusicProvider({ children }: { children: ReactNode }) {
  const { data } = useStore();
  const [ui] = useState(readUi);
  const [currentId, setCurrentId] = useState<string | null>(ui.id);
  const [panelOpen, setPanelOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(ui.collapsed);
  const [corner, setCorner] = useState<Corner>(ui.corner);
  const [inFocus, setInFocus] = useState(false);
  const [peek, setPeek] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(UI_KEY, JSON.stringify({ id: currentId, collapsed, corner }));
    } catch {
      /* ignore */
    }
  }, [currentId, collapsed, corner]);

  const current = data.playlists.find((p) => p.id === currentId) ?? null;

  const play = useCallback((id: string) => {
    setCurrentId(id);
    setCollapsed(false);
  }, []);

  const setFocus = useCallback((v: boolean) => {
    setInFocus(v);
    if (!v) setPeek(false);
  }, []);

  const api = useMemo<MusicApi>(
    () => ({
      current,
      panelOpen,
      collapsed,
      corner,
      inFocus,
      peek,
      play,
      stop: () => setCurrentId(null),
      openPanel: () => setPanelOpen(true),
      closePanel: () => setPanelOpen(false),
      setCollapsed,
      setCorner,
      setInFocus: setFocus,
      setPeek,
    }),
    [current, panelOpen, collapsed, corner, inFocus, peek, play, setFocus],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useMusic() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useMusic must be used inside MusicProvider');
  return c;
}
