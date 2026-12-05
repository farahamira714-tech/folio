/**
 * Saves a file for the reader. In a normal browser this is a plain download link.
 * When Folio is hosted as a Claude artifact, plain downloads are blocked by the frame,
 * so the host's own "downloads" capability is used instead (it asks the reader first).
 */

interface HostSaver {
  save(req: { filename: string; data: string | Blob }): Promise<unknown>;
}
type HostWindow = Window & { claude?: { use?: (name: string) => Promise<unknown> } };

let saver: Promise<HostSaver | null> | null = null;

/** Asks the host for its downloads capability once; resolves null outside an artifact */
export function prepareHostSaver(): Promise<HostSaver | null> {
  if (saver) return saver;
  const host = (window as HostWindow).claude;
  if (!host?.use) return Promise.resolve(null); // not (yet) inside an artifact: check again next time
  saver = host.use('downloads').then((d) => (d as HostSaver | null) ?? null, () => null);
  return saver;
}

/** Turns a base64 data: URL (e.g. a rendered PNG) into a Blob without fetch() */
export function dataUrlToBlob(url: string): Blob {
  const [head, body] = url.split(',', 2);
  const type = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

function anchorDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Resolves true when the file was handed over, false if the reader declined it */
export async function saveFile(filename: string, data: string | Blob, type = 'application/octet-stream'): Promise<boolean> {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const host = await prepareHostSaver();
  if (host) {
    try {
      await host.save({ filename, data: blob });
      return true;
    } catch {
      return false;
    }
  }
  anchorDownload(filename, blob);
  return true;
}
