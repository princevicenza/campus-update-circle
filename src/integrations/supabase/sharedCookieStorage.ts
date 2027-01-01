import { brokeredPreviewStorage, type PreviewAuthStorage } from './previewAuthStorage';

const CHUNK_SIZE = 3400;
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const SHARED_DOMAIN = '.mycampulse.app';

function isSharedCampulseHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === 'mycampulse.app' || h.endsWith('.mycampulse.app');
}

function readCookieMap(): Map<string, string> {
  const map = new Map<string, string>();
  if (typeof document === 'undefined' || !document.cookie) return map;
  for (const part of document.cookie.split('; ')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq);
    const v = part.slice(eq + 1);
    map.set(k, v);
  }
  return map;
}

function writeCookie(name: string, encodedValue: string, maxAge = COOKIE_MAX_AGE_SECONDS) {
  document.cookie = `${name}=${encodedValue}; Domain=${SHARED_DOMAIN}; Path=/; SameSite=Lax; Secure; Max-Age=${maxAge}`;
}

function clearCookieChunks(key: string, cookies: Map<string, string>) {
  writeCookie(key, '', 0);
  writeCookie(`${key}.chunks`, '', 0);
  for (let i = 0; i < 32; i++) {
    const chunkKey = `${key}.${i}`;
    if (cookies.has(chunkKey) || i < 8) {
      writeCookie(chunkKey, '', 0);
    }
  }
}

function readChunkedCookie(key: string): string | null {
  const cookies = readCookieMap();
  const countRaw = cookies.get(`${key}.chunks`);
  if (countRaw) {
    const count = Number(countRaw);
    if (!Number.isInteger(count) || count <= 0 || count > 32) return null;
    let joined = '';
    for (let i = 0; i < count; i++) {
      const part = cookies.get(`${key}.${i}`);
      if (part === undefined) return null;
      joined += part;
    }
    try {
      return decodeURIComponent(joined);
    } catch {
      return null;
    }
  }

  const single = cookies.get(key);
  if (single !== undefined) {
    try {
      return decodeURIComponent(single);
    } catch {
      return null;
    }
  }
  return null;
}

function writeChunkedCookie(key: string, value: string) {
  const existing = readCookieMap();
  clearCookieChunks(key, existing);
  const encoded = encodeURIComponent(value);
  if (encoded.length <= CHUNK_SIZE) {
    writeCookie(key, encoded);
    return;
  }
  const chunks: string[] = [];
  for (let i = 0; i < encoded.length; i += CHUNK_SIZE) {
    chunks.push(encoded.slice(i, i + CHUNK_SIZE));
  }
  chunks.forEach((chunk, i) => {
    writeCookie(`${key}.${i}`, chunk);
  });
  writeCookie(`${key}.chunks`, String(chunks.length));
}

/**
 * Shares Supabase auth sessions across *.mycampulse.app subdomains
 * (mycampulse.app, market.mycampulse.app, learn.mycampulse.app) using
 * chunked Domain=.mycampulse.app cookies, falling back to localStorage/preview
 * storage on localhost and preview hosts.
 */
export function sharedCampulseStorage(): PreviewAuthStorage | undefined {
  if (typeof window === 'undefined') return undefined;
  if (!isSharedCampulseHost(window.location.hostname)) {
    return brokeredPreviewStorage();
  }

  return {
    getItem(key: string): string | null {
      const fromCookie = readChunkedCookie(key);
      if (fromCookie !== null) return fromCookie;
      try {
        const fromLocal = window.localStorage.getItem(key);
        if (fromLocal !== null) {
          writeChunkedCookie(key, fromLocal);
          return fromLocal;
        }
      } catch {
        // ignore storage errors
      }
      return null;
    },
    setItem(key: string, value: string): void {
      writeChunkedCookie(key, value);
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // ignore storage errors
      }
    },
    removeItem(key: string): void {
      clearCookieChunks(key, readCookieMap());
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore storage errors
      }
    },
  };
}
