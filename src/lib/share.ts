import { INVITE_TEXT, SITE_NAME, SITE_URL } from '../config';
import { saveFile } from './saveFile';

/**
 * What happened after a share attempt, so the button can say so:
 * shared (the system share sheet took it), copied (link copied, image downloaded where there was one),
 * downloaded (image saved but the link could not be copied), cancelled, failed.
 */
export type ShareOutcome = 'shared' | 'copied' | 'downloaded' | 'cancelled' | 'failed';

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

/** Copies text, with an old-school fallback for browsers that refuse the Clipboard API */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Shares an image with a short text through the system share sheet (phones: WhatsApp, Instagram…).
 * Without Web Share support it downloads the image and copies the site link instead.
 */
export async function shareImage(blob: Blob, filename: string, text: string): Promise<ShareOutcome> {
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  const data: ShareData = { files: [file], text, title: SITE_NAME };
  if (typeof navigator.share === 'function' && navigator.canShare?.(data)) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if (isAbort(e)) return 'cancelled';
      // refused (e.g. inside a sandboxed frame): fall through to download + copy
    }
  }
  const saved = await saveFile(filename, blob);
  if (!saved) return 'cancelled';
  return (await copyText(SITE_URL)) ? 'copied' : 'downloaded';
}

/** Shares the site link (the "Share Folio with a friend" invitation); copies it where sharing is unsupported */
export async function shareSite(text = INVITE_TEXT): Promise<ShareOutcome> {
  const data: ShareData = { title: SITE_NAME, text, url: SITE_URL };
  if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(data))) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if (isAbort(e)) return 'cancelled';
    }
  }
  return (await copyText(SITE_URL)) ? 'copied' : 'failed';
}
