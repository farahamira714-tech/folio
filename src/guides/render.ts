import { Marked, type Tokens } from 'marked';

export interface Rendered {
  html: string;
  sections: { id: string; title: string }[];
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Markdown → article HTML: numbered section headings and pull-quotes */
export function renderGuide(body: string): Rendered {
  const sections: Rendered['sections'] = [];
  const md = new Marked({ gfm: true });
  md.use({
    renderer: {
      heading(this: { parser: { parseInline: (t: Tokens.Heading['tokens']) => string } }, token: Tokens.Heading) {
        const text = this.parser.parseInline(token.tokens);
        if (token.depth !== 2) return `<h${token.depth}>${text}</h${token.depth}>\n`;
        const id = slugify(token.text) || `section-${sections.length + 1}`;
        sections.push({ id, title: token.text.replace(/[*_`]/g, '') });
        const n = String(sections.length).padStart(2, '0');
        return `<h2 id="${id}"><span class="guide-num" aria-hidden="true">${n}</span>${text}</h2>\n`;
      },
      blockquote(this: { parser: { parse: (t: Tokens.Blockquote['tokens']) => string } }, token: Tokens.Blockquote) {
        return `<blockquote class="pull-quote">${this.parser.parse(token.tokens)}</blockquote>\n`;
      },
    },
  });
  return { html: smartQuotes(md.parse(body, { async: false }) as string), sections };
}

/** Typographer's quotes in text (never inside tags or code): don't → don’t, "word" → “word” */
function smartQuotes(html: string): string {
  let inCode = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        if (/^<(code|pre)\b/i.test(part)) inCode++;
        else if (/^<\/(code|pre)>/i.test(part)) inCode = Math.max(0, inCode - 1);
        return part;
      }
      if (inCode) return part;
      return part
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/(^|[\s(\[—–-])"/g, '$1“')
        .replace(/"/g, '”')
        .replace(/(^|[\s(\[—–-])'/g, '$1‘')
        .replace(/'/g, '’');
    })
    .join('');
}
