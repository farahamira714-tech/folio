# Folio — your link

**Public link (anyone can open it):** https://folio-mu-mauve.vercel.app

Hosted on Vercel (project `folio`). Everything works there, including the music player and downloads. Code: https://github.com/farahamira714-tech/folio

**Private Claude copy:** https://claude.ai/artifact/25CUrpUgKQXEZLySvidfUQ

Published 5 December 2026 as a Claude artifact. It is private to your Claude account: sign in to claude.ai to open it. To let others open it, use the Share button on that page. Online, the Spotify/YouTube/SoundCloud player cannot load (embedded sites are blocked there); everything else works, and backups and Year Issue images are saved after a confirmation.

**Local link:** http://localhost:5173

That address works while the app is running on this computer. To start it, open PowerShell in this folder and run:

```powershell
npm.cmd run dev
```

then open http://localhost:5173 in your browser. Leave the PowerShell window open while you use it.

## The final (production) version

The optimised build is already in the `dist` folder (built 5 December 2026). To try that exact version:

```powershell
npm.cmd run build
```

```powershell
npm.cmd run preview
```

and open the address it prints (normally http://localhost:4173).

To put Folio online, upload the contents of `dist` to any static host (Netlify Drop, Vercel, GitHub Pages, Cloudflare Pages). Opening `dist/index.html` directly by double-click will not work: it has to be served.

## Good to know

- Your data lives only in the browser you use (localStorage). Use **Settings → Data → Download my data** to keep a backup, and **Import data** to restore it.
- Each browser and each address (localhost:5173, localhost:4173, an online host) keeps its own separate data.
- Optional ambience sounds go in `public/sounds/` (see the README there). Brown noise works without any file.
