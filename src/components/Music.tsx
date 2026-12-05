import { useRef, useState, type FormEvent, type PointerEvent as RPointerEvent } from 'react';
import { ChevronDown, ChevronUp, Move, Music2, Play, X } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { useMusic, type Corner } from '../hooks/useMusic';
import { PLATFORM_LABEL, embedHeight, parseMusicLink } from '../lib/music';
import { cn, icon } from '../lib/utils';
import { EditableText, Modal } from './ui';

/* ---------------------------------------------------------------- */
/* Header button                                                     */
/* ---------------------------------------------------------------- */
export function MusicButton() {
  const m = useMusic();
  return (
    <button type="button" onClick={m.openPanel} className={cn('btn-ghost', m.current && 'text-terra')} aria-haspopup="dialog">
      <Music2 {...icon} size={14} />
      <span className="hidden sm:inline">Music</span>
      <span className="sr-only sm:hidden">Music</span>
    </button>
  );
}

/* ---------------------------------------------------------------- */
/* Panel: paste a link, keep a shelf of playlists                    */
/* ---------------------------------------------------------------- */
export function MusicPanel() {
  const m = useMusic();
  return (
    <Modal
      open={m.panelOpen}
      onClose={m.closePanel}
      kicker="Music"
      title={
        <>
          Something to <em>listen</em> to
        </>
      }
    >
      {m.panelOpen && <MusicPanelBody />}
    </Modal>
  );
}

function MusicPanelBody() {
  const { data, addPlaylist, renamePlaylist, removePlaylist } = useStore();
  const m = useMusic();
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = parseMusicLink(link);
    if (!r.ok) return setError(r.error);
    const existing = data.playlists.find((p) => p.embed === r.embed);
    if (existing) {
      m.play(existing.id);
    } else {
      const n = data.playlists.filter((p) => p.platform === r.platform).length + 1;
      const id = addPlaylist({ platform: r.platform, embed: r.embed, source: link.trim(), name: `${r.name} No. ${String(n).padStart(2, '0')}` });
      m.play(id);
    }
    setLink('');
    setError('');
  };

  return (
    <div className="space-y-10">
      <form onSubmit={submit} noValidate>
        <label className="block">
          <span className="label mb-1 block">Paste a link</span>
          <span className="flex items-end gap-4">
            <input
              autoFocus
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setError('');
              }}
              placeholder="open.spotify.com/playlist/…"
              autoComplete="off"
              aria-invalid={!!error}
              aria-describedby={error ? 'music-error' : 'music-hint'}
              className="field font-serif text-[22px] italic"
            />
            <button type="submit" className="btn btn-solid mb-1 shrink-0" disabled={!link.trim()}>
              <Play {...icon} size={14} /> Play
            </button>
          </span>
        </label>
        {error ? (
          <p id="music-error" role="alert" className="mt-2 text-[12px] text-terra">
            {error}
          </p>
        ) : (
          <p id="music-hint" className="mt-2 text-[12px] text-navy/70">
            Spotify playlists, albums and tracks · YouTube videos and playlists · SoundCloud tracks and sets.
          </p>
        )}
      </form>

      <div>
        <p className="label mb-3">Your shelf</p>
        {data.playlists.length === 0 ? (
          <p className="font-serif text-[22px] italic leading-snug text-navy/70">Paste a Spotify, YouTube or SoundCloud link to bring your music here.</p>
        ) : (
          <ul className="border-t border-navy">
            {data.playlists.map((p) => {
              const playing = m.current?.id === p.id;
              return (
                <li key={p.id} className="flex items-center gap-4 border-b border-hair py-3">
                  <button
                    type="button"
                    onClick={() => (playing ? m.stop() : m.play(p.id))}
                    aria-label={playing ? `Stop ${p.name}` : `Play ${p.name}`}
                    aria-pressed={playing}
                    className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-colors', playing ? 'border-terra text-terra' : 'border-navy/40 hover:border-navy')}
                  >
                    {playing ? <span className="h-2.5 w-2.5 bg-terra" /> : <Play {...icon} size={13} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <EditableText
                      value={p.name}
                      onSave={(v) => v && renamePlaylist(p.id, v.slice(0, 60))}
                      label="Playlist name"
                      className="font-serif text-[20px] leading-tight"
                      inputClassName="font-serif text-[18px]"
                    />
                    <span className="label mt-1 block text-[9px]">
                      {PLATFORM_LABEL[p.platform]}
                      {playing && <span className="text-terra"> · Now playing</span>}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (playing) m.stop();
                      removePlaylist(p.id);
                    }}
                    aria-label={`Remove ${p.name}`}
                    className="p-1 text-navy/70 hover:text-terra"
                  >
                    <X {...icon} size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="border-t border-hair pt-5 text-[12px] leading-relaxed text-navy/70">
        Spotify plays full songs if you’re logged in to Spotify in this browser, otherwise 30-second previews. Music keeps playing while you move between pages, and alongside the Soundscape.
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Mini player: docked in a corner, never remounted                  */
/* ---------------------------------------------------------------- */
const CORNER_CLASS: Record<Corner, string> = {
  br: 'bottom-4 right-4 md:bottom-6 md:right-6',
  bl: 'bottom-4 left-4 md:bottom-6 md:left-6',
  tr: 'top-4 right-4 md:top-6 md:right-6',
  tl: 'top-4 left-4 md:top-6 md:left-6',
};
const NEXT_CORNER: Record<Corner, Corner> = { br: 'bl', bl: 'tl', tl: 'tr', tr: 'br' };

export function MiniPlayer() {
  const m = useMusic();
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const p = m.current;
  if (!p) return null;

  // in focus mode the player hides (still playing) unless the reader peeks
  const hidden = m.inFocus && !m.peek;
  const collapsed = m.collapsed && !(m.inFocus && m.peek);

  const onDown = (e: RPointerEvent) => {
    if ((e.target as HTMLElement).closest('button:not([data-drag])')) return;
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    if (Math.abs(d.dx) + Math.abs(d.dy) > 4) setOffset({ x: d.dx, y: d.dy });
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !offset) return setOffset(null);
    // snap to the nearest corner
    const r = boxRef.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const right = cx > window.innerWidth / 2;
    const bottom = cy > window.innerHeight / 2;
    m.setCorner(`${bottom ? 'b' : 't'}${right ? 'r' : 'l'}` as Corner);
    setOffset(null);
    void e;
  };

  return (
    <div
      ref={boxRef}
      role="region"
      aria-label={`Music player: ${p.name}`}
      className={cn(
        'fixed z-[68] transition-[opacity] duration-200',
        CORNER_CLASS[m.corner],
        hidden && 'pointer-events-none opacity-0',
        !offset && 'transition-all',
      )}
      style={offset ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : undefined}
    >
      {/* the pill (collapsed) */}
      {collapsed && (
        <div className="flex items-center gap-1 border border-hair bg-paper py-1 pl-1 pr-1.5 shadow-lift">
          <button type="button" onClick={() => m.setCollapsed(false)} className="flex max-w-[64vw] items-center gap-2 px-2.5 py-1.5 text-left sm:max-w-[320px]" aria-label={`Expand player: ${p.name}`}>
            <span aria-hidden className="text-terra">♪</span>
            <span className="label shrink-0 text-[9px]">Now playing —</span>
            <span className="truncate font-serif text-[15px] italic">{p.name}</span>
            <ChevronUp {...icon} size={13} className="shrink-0 text-navy/70" />
          </button>
          <button type="button" onClick={m.stop} aria-label="Stop music" className="p-1.5 text-navy/70 hover:text-terra">
            <X {...icon} size={13} />
          </button>
        </div>
      )}

      {/* the card (expanded). The iframe stays mounted while collapsed so the music never stops. */}
      <div
        className={cn('w-[min(340px,calc(100vw-2rem))] border border-hair bg-paper shadow-lift', collapsed && 'pointer-events-none absolute h-px w-px overflow-hidden opacity-0')}
        aria-hidden={collapsed}
      >
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          className="flex cursor-grab touch-none items-center gap-2 border-b border-hair px-3 py-2 active:cursor-grabbing"
        >
          <span aria-hidden className="text-terra">♪</span>
          <span className="min-w-0 flex-1">
            <span className="label block text-[9px]">{PLATFORM_LABEL[p.platform]} · Now playing</span>
            <span className="block truncate font-serif text-[16px] italic leading-tight">{p.name}</span>
          </span>
          <button type="button" data-drag onClick={() => m.setCorner(NEXT_CORNER[m.corner])} aria-label="Move player to the next corner" title="Drag, or click to move" className="p-1 text-navy/70 hover:text-navy">
            <Move {...icon} size={13} />
          </button>
          <button type="button" onClick={() => (m.inFocus ? m.setPeek(false) : m.setCollapsed(true))} aria-label="Collapse player" className="p-1 text-navy/70 hover:text-navy">
            <ChevronDown {...icon} size={14} />
          </button>
          <button type="button" onClick={m.stop} aria-label="Stop music" className="p-1 text-navy/70 hover:text-terra">
            <X {...icon} size={14} />
          </button>
        </div>
        <iframe
          key={p.id}
          src={p.embed}
          title={`${PLATFORM_LABEL[p.platform]} player: ${p.name}`}
          width="100%"
          height={embedHeight(p.platform, false)}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="block border-0"
          style={{ colorScheme: 'normal' }}
        />
      </div>
    </div>
  );
}

/** Tiny toggle shown inside focus mode */
export function FocusMusicToggle() {
  const m = useMusic();
  if (!m.current) return null;
  return (
    <button type="button" onClick={() => m.setPeek(!m.peek)} aria-pressed={m.peek} aria-label={m.peek ? 'Hide music player' : 'Show music player'} className={cn('btn-ghost p-2', 'text-terra')}>
      <Music2 {...icon} size={15} />
    </button>
  );
}
