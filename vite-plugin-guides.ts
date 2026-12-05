import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const ENTRY = '/src/guides/entry-server.tsx';

/**
 * Dev server only:
 * - /guides, /guides/<slug>, /sitemap.xml and /robots.txt are rendered the same way the build does
 * - /__og draws the 1200x630 share pictures in the browser and saves them to public/og/
 */
export function guidesDev(): Plugin {
  return {
    name: 'folio-guides-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        try {
          if (url === '/guides' || url === '/guides/' || url.startsWith('/guides/')) {
            const mod = await server.ssrLoadModule(ENTRY);
            const template = fs.readFileSync(path.resolve('index.html'), 'utf8');
            const html = mod.renderPage(url, template, { dev: true }) as string | null;
            if (!html) return next();
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(await server.transformIndexHtml(url, html));
            return;
          }
          if (url === '/sitemap.xml' || url === '/robots.txt') {
            const mod = await server.ssrLoadModule(ENTRY);
            res.setHeader('Content-Type', url.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8');
            res.end(url.endsWith('.xml') ? mod.sitemapXml() : mod.robotsTxt());
            return;
          }
          if (url === '/__og') {
            const mod = await server.ssrLoadModule(ENTRY);
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(ogPage(JSON.stringify(mod.ogSpecs()).replace(/</g, '\\u003c'), String(mod.SITE_URL)));
            return;
          }
          if (url === '/__og/save' && req.method === 'POST') {
            const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
            if (!/^[a-z0-9-]+$/.test(name)) {
              res.statusCode = 400;
              res.end('bad name');
              return;
            }
            const chunks: Buffer[] = [];
            for await (const c of req) chunks.push(c as Buffer);
            const data = Buffer.concat(chunks).toString('utf8').replace(/^data:image\/png;base64,/, '');
            const dir = path.resolve('public', 'og');
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, `${name}.png`), Buffer.from(data, 'base64'));
            res.end('ok');
            return;
          }
        } catch (e) {
          server.ssrFixStacktrace(e as Error);
          return next(e);
        }
        next();
      });
    },
  };
}

/** A page that draws each share picture on a canvas with the site's fonts and saves it */
function ogPage(specs: string, siteUrl: string): string {
  const host = siteUrl.replace(/^https?:\/\//, '');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Folio share pictures</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@500&display=swap" rel="stylesheet">
<style>body{font:14px system-ui;margin:24px;background:#eee}canvas{width:600px;height:315px;display:block;margin:12px 0;box-shadow:0 1px 4px #0002}</style></head>
<body><p id="s">Drawing…</p><div id="out"></div><script>
const SPECS=${specs}, HOST=${JSON.stringify(host)};
const CREAM='#F5F1E8', INK='#1B2A4A', TERRA='#B5654A';
function wrap(ctx,text,max){const words=text.split(' ');const lines=[];let line='';for(const w of words){const t=line?line+' '+w:w;if(ctx.measureText(t).width>max&&line){lines.push(line);line=w}else line=t}if(line)lines.push(line);return lines}
function track(ctx,text,x,y,spacing){for(const ch of text){ctx.fillText(ch,x,y);x+=ctx.measureText(ch).width+spacing}}
async function draw(spec){const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d');
x.fillStyle=CREAM;x.fillRect(0,0,1200,630);
x.fillStyle=INK;x.fillRect(72,140,1056,2);
x.font='400 68px "Instrument Serif"';x.fillText('Folio',72,112);const fw=x.measureText('Folio').width;x.fillStyle=TERRA;x.fillText('.',72+fw,112);
x.fillStyle=TERRA;x.fillRect(72,196,36,2);x.fillStyle=INK;x.globalAlpha=.75;x.font='500 20px "Inter Tight"';track(x,spec.kicker.toUpperCase(),124,203,4);x.globalAlpha=1;
let size=88,lines;do{x.font='400 '+size+'px "Instrument Serif"';lines=wrap(x,spec.title,1020);size-=4}while(lines.length>3&&size>52);
size+=4;const lh=size*0.98;x.fillStyle=INK;lines.forEach((l,i)=>x.fillText(l,72,300+i*lh));
x.globalAlpha=.55;x.font='500 17px "Inter Tight"';const credit=('Made with Folio · '+HOST).toUpperCase();let w=0;for(const ch of credit)w+=x.measureText(ch).width+4;track(x,credit,1128-w,574,4);x.globalAlpha=1;
document.getElementById('out').appendChild(c);
const r=await fetch('/__og/save?name='+spec.name,{method:'POST',body:c.toDataURL('image/png')});if(!r.ok)throw new Error(spec.name)}
(async()=>{await document.fonts.load('88px "Instrument Serif"');await document.fonts.load('500 20px "Inter Tight"');await document.fonts.ready;
for(const s of SPECS)await draw(s);document.getElementById('s').textContent='Done: '+SPECS.length+' pictures saved to public/og/';})().catch(e=>{document.getElementById('s').textContent='Failed: '+e.message});
</script></body></html>`;
}
