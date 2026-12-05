/**
 * Build-time renderer (also used by the dev server for /guides).
 * Turns the home page and every guide into real HTML with its own tags, so search engines
 * and link previews read the text without running JavaScript. Also writes sitemap.xml and robots.txt.
 */
import fs from 'node:fs';
import path from 'node:path';
import ReactDOMServer from 'react-dom/server';
import { GOOGLE_SITE_VERIFICATION, INVITE_TEXT, SITE_NAME, SITE_URL } from '../config';
import { StoreProvider } from '../hooks/useStore';
import { Welcome } from '../components/Welcome';
import { GUIDES, guideNumber, guidePath, type Guide } from './catalog';
import { renderGuide } from './render';
import { GuideArticlePage, GuidesIndexPage } from './pages';

export { SITE_URL };

interface Meta {
  path: string;
  title: string;
  description: string;
  image: string;
  type: 'website' | 'article';
  jsonLd: object[];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const abs = (p: string) => `${SITE_URL}${p}`;

/** A guide's own share picture if it was generated (public/og/<slug>.png), else the general one */
function ogImage(name: string): string {
  const file = path.join(process.cwd(), 'public', 'og', `${name}.png`);
  return abs(fs.existsSync(file) ? `/og/${name}.png` : '/og/home.png');
}

const HOME_TITLE = 'Folio — a calm, editorial study planner';
const HOME_DESCRIPTION =
  'Plan your days, tasks, habits, exams and study sessions in a planner set like a magazine. Free, no account needed — everything stays in your browser.';
const GUIDES_TITLE = 'Guides — notes on studying well · Folio';
const GUIDES_DESCRIPTION =
  'Short, practical guides on the Pomodoro method, exam weeks, study habits, weekly reviews and planning — from Folio, the editorial study planner.';

const publisher = { '@type': 'Organization', name: SITE_NAME, url: abs('/') };

function homeMeta(): Meta {
  return {
    path: '/',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    image: ogImage('home'),
    type: 'website',
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: abs('/'), description: HOME_DESCRIPTION },
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: SITE_NAME,
        url: abs('/'),
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Any (web browser)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: INVITE_TEXT,
      },
    ],
  };
}

function guidesMeta(): Meta {
  return {
    path: '/guides',
    title: GUIDES_TITLE,
    description: GUIDES_DESCRIPTION,
    image: ogImage('guides'),
    type: 'website',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Folio Guides',
        url: abs('/guides'),
        description: GUIDES_DESCRIPTION,
        hasPart: GUIDES.map((g) => ({ '@type': 'Article', headline: g.title, url: abs(guidePath(g)) })),
      },
    ],
  };
}

function articleMeta(g: Guide): Meta {
  const image = ogImage(g.slug);
  return {
    path: guidePath(g),
    title: `${g.title} · Folio Guides`,
    description: g.description,
    image,
    type: 'article',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: g.title,
        description: g.description,
        image: [image],
        datePublished: g.date,
        dateModified: g.updated,
        author: publisher,
        publisher,
        mainEntityOfPage: { '@type': 'WebPage', '@id': abs(guidePath(g)) },
        articleSection: g.kicker,
        timeRequired: `PT${g.minutes}M`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Folio', item: abs('/') },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: abs('/guides') },
          { '@type': 'ListItem', position: 3, name: g.title, item: abs(guidePath(g)) },
        ],
      },
    ],
  };
}

function headTags(m: Meta): string {
  const url = abs(m.path);
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${m.type}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${m.image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:locale" content="en_GB" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${m.image}" />`,
  ];
  if (GOOGLE_SITE_VERIFICATION.trim()) tags.push(`<meta name="google-site-verification" content="${esc(GOOGLE_SITE_VERIFICATION.trim())}" />`);
  for (const data of m.jsonLd) tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);
  return tags.map((t) => `    ${t}`).join('\n');
}

/** Replaces the template's title and description with the page's own tags */
function withHead(template: string, m: Meta): string {
  return template
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace('</head>', `${headTags(m)}\n  </head>`);
}

/** Wires the edition switch and the share button on pages that ship without React */
const PAGE_SCRIPT = `(function(){
var root=document.documentElement,URL_=${JSON.stringify(SITE_URL)},TEXT=${JSON.stringify(INVITE_TEXT)};
function sync(){var n=root.classList.contains('dark');document.querySelectorAll('[data-edition]').forEach(function(b){b.setAttribute('aria-pressed',String((b.getAttribute('data-edition')==='night')===n))})}
function save(t){try{var raw=localStorage.getItem('folio:v2');if(raw){var d=JSON.parse(raw);d.settings=d.settings||{};d.settings.theme=t;localStorage.setItem('folio:v2',JSON.stringify(d))}else{localStorage.setItem('folio:guide-theme',t)}}catch(e){}}
function note(btn,msg){var n=btn.parentNode&&btn.parentNode.querySelector('[data-share-note]');if(!n)return;n.textContent=msg;clearTimeout(n._t);n._t=setTimeout(function(){n.textContent=''},2400)}
function copy(){try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(URL_).then(function(){return true},function(){return false})}catch(e){}return Promise.resolve(false)}
function share(btn){var data={title:'Folio',text:TEXT,url:URL_};var fallback=function(){copy().then(function(ok){note(btn,ok?'Link copied':'Copy failed — try again')})};
if(navigator.share){navigator.share(data).catch(function(err){if(!err||err.name!=='AbortError')fallback()})}else fallback()}
document.addEventListener('click',function(e){var t=e.target;if(!(t instanceof Element))return;
var b=t.closest('[data-edition]');if(b){var ed=b.getAttribute('data-edition');root.classList.add('theme-switching');root.classList.toggle('dark',ed==='night');var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',ed==='night'?'#141F38':'#F5F1E8');save(ed);sync();setTimeout(function(){root.classList.remove('theme-switching')},320);return}
var s=t.closest('[data-share-folio]');if(s)share(s)});
sync();})();`;

/** A page without the app: no React bundle, its markup, the small script above */
function staticDocument(template: string, m: Meta, markup: string, dev: boolean): string {
  let html = withHead(template, m)
    .replace(/\s*<script type="module"[^>]*><\/script>/g, '')
    .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
    .replace('<div id="root"></div>', `<div id="root">${markup}</div>`)
    .replace('</body>', `  <script>${PAGE_SCRIPT}</script>\n  </body>`);
  // in dev the stylesheet arrives through main.tsx, which a static page doesn't load
  if (dev) html = html.replace('</head>', '    <link rel="stylesheet" href="/src/index.css" />\n  </head>');
  return html;
}

/** The home page: the app as usual, with the welcome page pre-rendered inside #root (React replaces it) */
function homeDocument(template: string): string {
  const markup = ReactDOMServer.renderToString(
    <StoreProvider>
      <Welcome />
    </StoreProvider>,
  );
  return withHead(template, homeMeta()).replace('<div id="root"></div>', `<div id="root"><div data-prerendered>${markup}</div></div>`);
}

export interface PageFile {
  path: string;
  file: string;
}

/** Every pre-rendered page and the file it is written to (Vercel serves /guides/x from guides/x.html) */
export function pageList(): PageFile[] {
  return [
    { path: '/', file: 'index.html' },
    { path: '/guides', file: 'guides.html' },
    ...GUIDES.map((g) => ({ path: guidePath(g), file: `guides/${g.slug}.html` })),
  ];
}

export function renderPage(url: string, template: string, { dev = false } = {}): string | null {
  const p = url.replace(/\/+$/, '') || '/';
  if (p === '/') return homeDocument(template);
  if (p === '/guides') return staticDocument(template, guidesMeta(), ReactDOMServer.renderToStaticMarkup(<GuidesIndexPage />), dev);
  const g = GUIDES.find((x) => guidePath(x) === p);
  if (!g) return null;
  const markup = ReactDOMServer.renderToStaticMarkup(<GuideArticlePage guide={g} rendered={renderGuide(g.body)} />);
  return staticDocument(template, articleMeta(g), markup, dev);
}

export function sitemapXml(today = new Date().toISOString().slice(0, 10)): string {
  const latest = GUIDES.reduce((d, g) => (g.updated > d ? g.updated : d), '');
  const entries: [string, string][] = [
    ['/', today],
    ['/guides', latest || today],
    ...GUIDES.map((g): [string, string] => [guidePath(g), g.updated || today]),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(([p, d]) => `  <url>\n    <loc>${abs(p)}</loc>\n    <lastmod>${d}</lastmod>\n  </url>`).join('\n')}
</urlset>
`;
}

export function robotsTxt(): string {
  return `User-agent: *
Allow: /

Sitemap: ${abs('/sitemap.xml')}
`;
}

/** What the share-picture maker (/__og, dev only) draws */
export function ogSpecs(): { name: string; kicker: string; title: string }[] {
  return [
    { name: 'home', kicker: 'A calm, editorial study planner', title: 'Plan, focus and study — set like a magazine.' },
    { name: 'guides', kicker: 'Folio Guides', title: 'Notes on studying well.' },
    ...GUIDES.map((g) => ({ name: g.slug, kicker: `Folio Guides · ${guideNumber(g)} · ${g.kicker}`, title: g.title })),
  ];
}
