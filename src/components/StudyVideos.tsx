import { useState, type FormEvent } from 'react';
import { ArrowUpRight, ExternalLink, Play, Plus, X } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import type { SavedVideo } from '../lib/types';
import { VIDEO_CATEGORIES, embedUrl, parseYouTubeId, thumbnailUrl, watchUrl } from '../lib/youtube';
import { cn, icon } from '../lib/utils';
import { EditableText, Empty } from './ui';

export function VideoChips() {
  return (
    <ul className="flex flex-wrap gap-2">
      {VIDEO_CATEGORIES.map((c) => (
        <li key={c.label}>
          <a
            href={c.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded-full border border-navy/30 px-4 py-2 text-[12px] tracking-[0.02em] transition-colors duration-200 hover:border-navy hover:bg-navy hover:text-cream"
          >
            {c.label}
            <ArrowUpRight {...icon} size={12} className="opacity-60 group-hover:opacity-100" />
            <span className="sr-only">(opens YouTube search in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function AddVideo() {
  const { data, addVideo } = useStore();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    const id = parseYouTubeId(url);
    if (!id) return setError('That doesn’t look like a YouTube link. Try copying it from the address bar.');
    if (data.videos.some((v) => v.id === id)) return setError('This one is already on your shelf.');
    addVideo(id, `Companion No. ${String(data.videos.length + 1).padStart(2, '0')}`);
    setUrl('');
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="add-video" className="label mb-1 block">
        Add your own video
      </label>
      <div className="flex items-end gap-4">
        <input
          id="add-video"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setError('');
          }}
          placeholder="Paste a YouTube link"
          inputMode="url"
          autoComplete="off"
          aria-invalid={!!error}
          aria-describedby={error ? 'add-video-error' : undefined}
          className="field font-serif text-[22px] italic"
        />
        <button type="submit" className="btn mb-1 shrink-0" disabled={!url.trim()}>
          <Plus {...icon} size={14} /> Add
        </button>
      </div>
      {error && (
        <p id="add-video-error" role="alert" className="mt-2 text-[12px] text-terra">
          {error}
        </p>
      )}
    </form>
  );
}

export function VideoShelf({ playing, onPlay }: { playing: string | null; onPlay: (id: string) => void }) {
  const { data, renameVideo, removeVideo } = useStore();
  if (data.videos.length === 0)
    return (
      <div className="border-t border-navy py-12">
        <Empty>Your study companions will live here. Paste a YouTube link to add one.</Empty>
      </div>
    );
  return (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-12 border-t border-navy pt-10 sm:grid-cols-2 lg:grid-cols-3">
      {data.videos.map((v, i) => (
        <li key={v.id} className={cn(i % 3 === 1 && 'lg:mt-12', i % 3 === 2 && 'lg:mt-4')}>
          <VideoCard video={v} index={i} active={playing === v.id} onPlay={() => onPlay(v.id)} onRename={(t) => renameVideo(v.id, t)} onRemove={() => removeVideo(v.id)} />
        </li>
      ))}
    </ul>
  );
}

function VideoCard({
  video,
  index,
  active,
  onPlay,
  onRename,
  onRemove,
}: {
  video: SavedVideo;
  index: number;
  active: boolean;
  onPlay: () => void;
  onRename: (t: string) => void;
  onRemove: () => void;
}) {
  return (
    <article className="card lift group">
      <button type="button" onClick={onPlay} className="relative block w-full overflow-hidden" aria-label={`Play ${video.title} next to the timer`}>
        <img
          src={thumbnailUrl(video.id)}
          alt=""
          loading="lazy"
          className="aspect-video w-full object-cover grayscale-[35%] transition-all duration-300 group-hover:grayscale-0"
        />
        <span
          className={cn(
            'absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-cream/95 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-navy',
            active && 'bg-terra text-cream',
          )}
        >
          <Play {...icon} size={11} /> {active ? 'Now playing' : 'Play'}
        </span>
      </button>
      <div className="p-5">
        <p className="label num mb-2 text-[10px]">No. {String(index + 1).padStart(2, '0')}</p>
        <EditableText
          value={video.title}
          onSave={(t) => t && onRename(t)}
          label="Video title"
          className="font-serif text-[22px] leading-tight"
          inputClassName="font-serif text-[20px]"
        />
        <div className="mt-4 flex items-center justify-between border-t border-hair pt-3">
          <a href={watchUrl(video.id)} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            YouTube <ExternalLink {...icon} size={12} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <button type="button" onClick={onRemove} className="btn-ghost hover:text-terra" aria-label={`Remove ${video.title}`}>
            <X {...icon} size={13} /> Remove
          </button>
        </div>
      </div>
    </article>
  );
}

export function VideoPlayer({ id, onClose }: { id: string; onClose: () => void }) {
  const { data } = useStore();
  const title = data.videos.find((v) => v.id === id)?.title ?? 'Study video';
  return (
    <figure className="animate-fade">
      <div className="mb-3 flex items-center justify-between gap-4">
        <figcaption className="label min-w-0 truncate">
          Now playing — <span className="normal-case tracking-normal text-navy">{title}</span>
        </figcaption>
        <button type="button" onClick={onClose} aria-label="Close video" className="p-1 text-navy/70 transition-colors hover:text-navy">
          <X {...icon} size={16} />
        </button>
      </div>
      <div className="card aspect-video w-full overflow-hidden shadow-soft">
        <iframe
          src={embedUrl(id)}
          title={title}
          className="h-full w-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </figure>
  );
}
