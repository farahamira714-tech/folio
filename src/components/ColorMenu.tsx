import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode, type TouchEvent } from 'react';
import { colorVars, type ColorName } from '../lib/palette';
import { ColorSwatches } from './ColorSwatches';

interface MenuState {
  x: number;
  y: number;
  title: string;
  value: ColorName | null;
  onChange: (c: ColorName | null) => void;
}

const Ctx = createContext<(m: MenuState) => void>(() => {});

/** One small colour menu for the whole app, opened by right-click or long-press on a coloured item */
export function ColorMenuProvider({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<Element | null>(null);

  const open = useCallback((m: MenuState) => {
    returnFocus.current = document.activeElement;
    setMenu(m);
  }, []);

  const close = useCallback(() => {
    setMenu(null);
    (returnFocus.current as HTMLElement | null)?.focus?.();
  }, []);

  useEffect(() => {
    if (!menu) return;
    // focus the selected swatch so arrow keys work straight away
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus());
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    const onScroll = () => setMenu(null);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [menu, close]);

  // keep the menu inside the viewport
  const W = 252;
  const H = 96;
  const left = menu ? Math.max(8, Math.min(menu.x, window.innerWidth - W - 8)) : 0;
  const top = menu ? Math.max(8, Math.min(menu.y, window.innerHeight - H - 8)) : 0;

  return (
    <Ctx.Provider value={open}>
      {children}
      {menu && (
        <div
          ref={ref}
          role="dialog"
          aria-label={`Colour for ${menu.title}`}
          className="fixed z-[80] animate-fade border border-hair bg-paper p-3 shadow-lift"
          style={{ left, top, width: W }}
        >
          <p className="label mb-2 truncate text-[10px]">Colour — {menu.title}</p>
          <ColorSwatches
            value={menu.value}
            label={`Colour for ${menu.title}`}
            size={16}
            onChange={(c) => {
              menu.onChange(c);
              setMenu({ ...menu, value: c });
            }}
          />
        </div>
      )}
    </Ctx.Provider>
  );
}

/**
 * Props to spread on any element that should open the colour menu:
 * right-click on desktop, long-press (500ms) on touch screens.
 */
export function useColorMenu(title: string, value: ColorName | null, onChange: (c: ColorName | null) => void) {
  return useColorMenus()(title, value, onChange);
}

/** Same as useColorMenu, for lists: call the returned function once per item */
export function useColorMenus() {
  const open = useContext(Ctx);
  const timer = useRef<number>();
  const clear = () => window.clearTimeout(timer.current);
  return (title: string, value: ColorName | null, onChange: (c: ColorName | null) => void) => ({
    bind: {
      onContextMenu: (e: MouseEvent) => {
        // let text fields keep their own menu (copy/paste)
        if ((e.target as HTMLElement).closest('input, textarea')) return;
        e.preventDefault();
        open({ x: e.clientX, y: e.clientY, title, value, onChange });
      },
      onTouchStart: (e: TouchEvent) => {
        const t = e.touches[0];
        clear();
        timer.current = window.setTimeout(() => open({ x: t.clientX, y: t.clientY, title, value, onChange }), 500);
      },
      onTouchEnd: clear,
      onTouchMove: clear,
    },
    /** Keyboard route: open the menu under a button */
    openAt: (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      open({ x: r.left, y: r.bottom + 6, title, value, onChange });
    },
  });
}

/** Item colour → class + inline variables (nothing when the item has no colour) */
export function colorAttrs(c: ColorName | null) {
  return c ? { className: 'colored', style: colorVars(c) } : { className: '', style: undefined };
}
