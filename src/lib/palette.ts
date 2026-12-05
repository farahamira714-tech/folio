import type { CSSProperties } from 'react';

/**
 * FOLIO colour palette — the single place to tweak item and subject colours.
 * Each colour has three tones per edition: a soft tint (background), an edge (lines, dots)
 * and a text tone (readable on the tint). `bold` is the strong background for the
 * "Bold" display style; its foreground is cream by day and deep navy by night.
 * Values are injected as CSS variables at start-up (see injectPalette).
 */

export type ColorName =
  | 'terracotta'
  | 'sage'
  | 'dusty'
  | 'ochre'
  | 'plum'
  | 'rose'
  | 'olive'
  | 'slate'
  | 'lavender'
  | 'teal'
  | 'peach'
  | 'ink';

interface Tones {
  tint: string;
  edge: string;
  text: string;
  bold: string;
}

export const PALETTE: { id: ColorName; label: string; day: Tones; night: Tones }[] = [
  // Bold day backgrounds use the text tone (edge tones are too light for cream text to pass AA)
  { id: 'terracotta', label: 'Terracotta', day: { tint: '#F3E1D9', edge: '#B5654A', text: '#7A3D2A', bold: '#8F4A33' }, night: { tint: '#3A2620', edge: '#D08068', text: '#F0C4B4', bold: '#D08068' } },
  { id: 'sage', label: 'Sage', day: { tint: '#E4E9DD', edge: '#8A9A7B', text: '#4E5B42', bold: '#56654A' }, night: { tint: '#262E24', edge: '#A6B597', text: '#D3DEC8', bold: '#A6B597' } },
  { id: 'dusty', label: 'Dusty blue', day: { tint: '#DFE6EE', edge: '#6F8BA8', text: '#3B536E', bold: '#435D7A' }, night: { tint: '#1F2A38', edge: '#8FA8C2', text: '#CBD9E8', bold: '#8FA8C2' } },
  { id: 'ochre', label: 'Ochre', day: { tint: '#F4E9CF', edge: '#C9A04A', text: '#6E5420', bold: '#7D6125' }, night: { tint: '#3A3220', edge: '#D9B566', text: '#F0DDB0', bold: '#D9B566' } },
  { id: 'plum', label: 'Plum', day: { tint: '#EADDE6', edge: '#8E5B7E', text: '#5A3550', bold: '#6E4262' }, night: { tint: '#33232F', edge: '#B07C9F', text: '#E3C7D9', bold: '#B07C9F' } },
  { id: 'rose', label: 'Rose', day: { tint: '#F5E1E1', edge: '#C48585', text: '#7E4848', bold: '#8A4F4F' }, night: { tint: '#3A2626', edge: '#D69C9C', text: '#F2D0D0', bold: '#D69C9C' } },
  { id: 'olive', label: 'Olive', day: { tint: '#E9E8D5', edge: '#8C8A4F', text: '#55542C', bold: '#5E5D30' }, night: { tint: '#2E2E20', edge: '#ABA96B', text: '#DCDBB4', bold: '#ABA96B' } },
  { id: 'slate', label: 'Slate', day: { tint: '#E3E5E8', edge: '#6B7280', text: '#3F4450', bold: '#4A505C' }, night: { tint: '#262A31', edge: '#9CA3AF', text: '#D5D9DF', bold: '#9CA3AF' } },
  { id: 'lavender', label: 'Lavender', day: { tint: '#E8E4F2', edge: '#8C80B8', text: '#554A82', bold: '#5D528C' }, night: { tint: '#2A2638', edge: '#A99ED1', text: '#DAD3F0', bold: '#A99ED1' } },
  { id: 'teal', label: 'Teal', day: { tint: '#DCEBE8', edge: '#4F8F86', text: '#2C5A54', bold: '#326660' }, night: { tint: '#1F3330', edge: '#72AFA6', text: '#C3E3DE', bold: '#72AFA6' } },
  { id: 'peach', label: 'Peach', day: { tint: '#F8E6D8', edge: '#D99A6C', text: '#7E4A26', bold: '#8A5530' }, night: { tint: '#3A2C22', edge: '#E5B08A', text: '#F5D7C0', bold: '#E5B08A' } },
  { id: 'ink', label: 'Navy', day: { tint: '#E0E4EC', edge: '#1B2A4A', text: '#1B2A4A', bold: '#1B2A4A' }, night: { tint: '#22304F', edge: '#F5F1E8', text: '#F5F1E8', bold: '#F5F1E8' } },
];

export const COLOR_IDS = PALETTE.map((p) => p.id);
export const colorLabel = (c: ColorName) => PALETTE.find((p) => p.id === c)?.label ?? c;
export const isColorName = (v: unknown): v is ColorName => typeof v === 'string' && (COLOR_IDS as string[]).includes(v);

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

function vars(theme: 'day' | 'night') {
  return PALETTE.map((p) => {
    const t = p[theme];
    return `--c-${p.id}-tint:${rgb(t.tint)};--c-${p.id}-edge:${rgb(t.edge)};--c-${p.id}-text:${rgb(t.text)};--c-${p.id}-bold:${rgb(t.bold)};`;
  }).join('');
}

/** Adds the palette's CSS variables once, before the first render */
export function injectPalette() {
  if (document.getElementById('folio-palette')) return;
  const style = document.createElement('style');
  style.id = 'folio-palette';
  style.textContent = `:root{${vars('day')}--bold-fg:245 241 232;}.dark{${vars('night')}--bold-fg:20 31 56;}`;
  document.head.appendChild(style);
}

/** Edge colour as a CSS value (dots, bars, lines) */
export const edgeVar = (c: ColorName) => `rgb(var(--c-${c}-edge))`;

/** Inline variables consumed by the `.colored` class (see index.css) */
export const colorVars = (c: ColorName) =>
  ({
    '--tint': `var(--c-${c}-tint)`,
    '--edge': `var(--c-${c}-edge)`,
    '--text': `var(--c-${c}-text)`,
    '--bold': `var(--c-${c}-bold)`,
  }) as CSSProperties;

/** Priority: the item's own colour, then its subject's colour, then none */
export function resolveColor(
  own: ColorName | null | undefined,
  subjectId: string | null | undefined,
  subjects: { id: string; color: ColorName }[],
): ColorName | null {
  if (own) return own;
  return (subjectId && subjects.find((s) => s.id === subjectId)?.color) || null;
}
