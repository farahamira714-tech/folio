export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

/** Lucide defaults: thin 1.25 stroke, decorative */
export const icon = { strokeWidth: 1.25, size: 16, 'aria-hidden': true } as const;
