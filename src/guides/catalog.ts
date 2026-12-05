/**
 * The guides, read from content/guides/*.md at build time.
 * This file only parses the front matter (no Markdown library), so the app can list the guides cheaply.
 */

export interface Guide {
  slug: string;
  title: string;
  description: string;
  number: number;
  kicker: string;
  date: string;
  updated: string;
  intro: string;
  ctaLabel: string;
  ctaHref: string;
  ctaText: string;
  /** estimated reading time, minutes */
  minutes: number;
  /** the Markdown body, front matter removed */
  body: string;
}

const files = import.meta.glob('../../content/guides/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function parseValue(v: string): string {
  const t = v.trim();
  if (t.startsWith('"') && t.endsWith('"')) {
    try {
      return JSON.parse(t) as string;
    } catch {
      return t.slice(1, -1);
    }
  }
  if (t.startsWith("'") && t.endsWith("'")) return t.slice(1, -1);
  return t;
}

function parse(path: string, raw: string): Guide | null {
  const text = raw.replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!m) return null; // not a guide (e.g. the folder's README)
  const meta: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = parseValue(line.slice(i + 1));
  }
  if (!meta.title) return null;
  const body = m[2].trim();
  const words = body.split(/\s+/).filter(Boolean).length;
  const slug = path.split('/').pop()!.replace(/\.md$/, '');
  return {
    slug,
    title: meta.title,
    description: meta.description ?? '',
    number: Number(meta.number) || 99,
    kicker: meta.kicker ?? 'Guide',
    date: meta.date ?? '',
    updated: meta.updated || meta.date || '',
    intro: meta.intro ?? '',
    ctaLabel: meta.ctaLabel ?? 'Open Folio',
    ctaHref: meta.ctaHref ?? '/',
    ctaText: meta.ctaText ?? '',
    minutes: Math.max(1, Math.ceil(words / 200)),
    body,
  };
}

export const GUIDES: Guide[] = Object.entries(files)
  .map(([path, raw]) => parse(path, raw))
  .filter((g): g is Guide => !!g)
  .sort((a, b) => a.number - b.number || a.title.localeCompare(b.title));

export const guideNumber = (g: Guide) => String(g.number).padStart(2, '0');

export const guidePath = (g: Guide) => `/guides/${g.slug}`;

/** "5 December 2026" from 2026-12-05, without time-zone surprises */
export function longDay(iso: string): string {
  const [y, mo, d] = iso.split('-').map(Number);
  if (!y || !mo || !d) return iso;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[mo - 1]} ${y}`;
}
