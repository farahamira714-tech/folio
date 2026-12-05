const ID = /^[A-Za-z0-9_-]{11}$/;

/** Extracts the 11-character video ID from any common YouTube link (or a bare ID) */
export function parseYouTubeId(input: string): string | null {
  const s = input.trim();
  if (ID.test(s)) return s;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  let id: string | null = null;
  if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') id = url.searchParams.get('v');
    else id = url.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/)?.[2] ?? null;
  }
  return id && ID.test(id) ? id : null;
}

export const thumbnailUrl = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
export const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

const search = (q: string) => `https://www.youtube.com/results?search_query=${q.trim().split(/\s+/).map(encodeURIComponent).join('+')}`;

export const VIDEO_CATEGORIES: { label: string; href: string }[] = [
  { label: 'Pomodoro 25/5', href: search('study with me pomodoro 25 5') },
  { label: 'Library ambience', href: search('study with me library ambience') },
  { label: 'Rain & lo-fi', href: search('study with me rain lofi') },
  { label: 'Café sounds', href: search('study with me cafe sounds') },
  { label: 'Late night', href: search('study with me late night') },
  { label: '2-hour session', href: search('study with me 2 hour session') },
];
