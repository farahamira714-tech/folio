// After `vite build`: writes the pre-rendered pages, sitemap.xml and robots.txt into dist/.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = path.resolve('dist');
const ssrDir = path.resolve('dist-ssr');
const ssr = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
const template = await readFile(path.join(dist, 'index.html'), 'utf8');

for (const page of ssr.pageList()) {
  const html = ssr.renderPage(page.path, template, { dev: false });
  if (!html) throw new Error(`Could not render ${page.path}`);
  const out = path.join(dist, page.file);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log(`  prerendered ${page.path.padEnd(36)} → dist/${page.file}`);
}

await writeFile(path.join(dist, 'sitemap.xml'), ssr.sitemapXml());
await writeFile(path.join(dist, 'robots.txt'), ssr.robotsTxt());
console.log('  wrote sitemap.xml and robots.txt');

await rm(ssrDir, { recursive: true, force: true });
