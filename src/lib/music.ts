import type { MusicPlatform } from './types';
import { parseYouTubeId } from './youtube';

export type MusicParse =
  | { ok: true; platform: MusicPlatform; embed: string; name: string; kind: string }
  | { ok: false; error: string };

const UNSUPPORTED = 'That link isn’t one we can play. Paste a Spotify, YouTube or SoundCloud link.';

const toUrl = (s: string) => {
  try {
    return new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
};

/** Turns a pasted Spotify / YouTube / SoundCloud link into an embeddable player URL */
export function parseMusicLink(input: string): MusicParse {
  const s = input.trim();
  if (!s) return { ok: false, error: 'Paste a link first.' };

  // spotify:playlist:ID style URIs
  const uri = s.match(/^spotify:(playlist|album|track):([A-Za-z0-9]+)$/);
  if (uri) return spotify(uri[1], uri[2]);

  const url = toUrl(s);
  if (!url) return { ok: false, error: UNSUPPORTED };
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '');

  if (host === 'open.spotify.com') {
    // /playlist/ID, /intl-fr/album/ID, /embed/track/ID
    const m = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track)\/([A-Za-z0-9]+)/);
    if (m) return spotify(m[1], m[2]);
    return { ok: false, error: 'That Spotify link isn’t a playlist, album or track.' };
  }

  if (/(^|\.)youtube\.com$|^youtu\.be$|youtube-nocookie\.com$/.test(host) || host === 'music.youtube.com') {
    const list = url.searchParams.get('list');
    const video = parseYouTubeId(s);
    if (list && /^[A-Za-z0-9_-]+$/.test(list)) {
      const embed = video
        ? `https://www.youtube-nocookie.com/embed/${video}?list=${list}&rel=0&modestbranding=1`
        : `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&rel=0&modestbranding=1`;
      return { ok: true, platform: 'youtube', embed, name: 'YouTube playlist', kind: 'Playlist' };
    }
    if (video) return { ok: true, platform: 'youtube', embed: `https://www.youtube-nocookie.com/embed/${video}?rel=0&modestbranding=1`, name: 'YouTube video', kind: 'Video' };
    return { ok: false, error: 'That YouTube link has no video or playlist in it.' };
  }

  if (host === 'soundcloud.com' || host === 'on.soundcloud.com') {
    const clean = `https://${host}${url.pathname}`.replace(/\/$/, '');
    if (url.pathname.split('/').filter(Boolean).length < 1) return { ok: false, error: 'That SoundCloud link doesn’t point to a track or set.' };
    const isSet = url.pathname.includes('/sets/');
    const embed = `https://w.soundcloud.com/player/?url=${encodeURIComponent(clean)}&color=%23b5654a&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false`;
    return { ok: true, platform: 'soundcloud', embed, name: isSet ? 'SoundCloud set' : 'SoundCloud track', kind: isSet ? 'Set' : 'Track' };
  }

  return { ok: false, error: UNSUPPORTED };
}

function spotify(type: string, id: string): MusicParse {
  const label = type === 'playlist' ? 'Playlist' : type === 'album' ? 'Album' : 'Track';
  return { ok: true, platform: 'spotify', embed: `https://open.spotify.com/embed/${type}/${id}`, name: `Spotify ${label.toLowerCase()}`, kind: label };
}

export const PLATFORM_LABEL: Record<MusicPlatform, string> = { spotify: 'Spotify', youtube: 'YouTube', soundcloud: 'SoundCloud' };

/** Height the embed needs to show its controls nicely */
export const embedHeight = (p: MusicPlatform, expanded: boolean) =>
  p === 'spotify' ? (expanded ? 352 : 152) : p === 'soundcloud' ? (expanded ? 300 : 166) : expanded ? 225 : 180;
