# Folio guides — how to add one

Each guide is one Markdown file in this folder. The file name becomes the address:
`study-tips.md` is published at `/guides/study-tips`.

1. Copy an existing guide and rename it (lowercase words joined by hyphens).
2. Edit the block between the `---` lines at the top:
   - `title`, `description` (one sentence for Google, about 150 characters), `kicker` (one word),
   - `number` (its place in the list), `date` (YYYY-MM-DD; add `updated:` when you revise it),
   - `intro` (the short italic opening),
   - `ctaLabel`, `ctaHref`, `ctaText` (the closing link to the app, e.g. `/#/study`).
   Put a title in quotes if it contains a colon.
3. Write the article below. `## Heading` makes a numbered section, `> text` makes a pull-quote.
4. Optional: make its share picture. Run `npm run dev`, open http://localhost:5173/__og and
   wait for "Done". Guides without their own picture use the general one.
5. Commit and push. The page, its Google tags and sitemap.xml are made automatically.

This README is not published.
