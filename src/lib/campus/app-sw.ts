// The only place that registers the offline app worker (/sw.js).
// Never runs in dev, iframes, or Lovable previews.
export const APP_SW = '/sw.js';

export function offlineAllowed() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false;
  if (!import.meta.env.PROD) return false;
  try { if (window.self !== window.top) return false; } catch { return false; }
  const h = window.location.hostname.toLowerCase();
  const label = h.split('.')[0] ?? '';
  if (/(\.lovable\.app|\.gpt-eng\.com|\.gptengineer\.run)$/.test(h) && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label))) return false;
  if (h === 'lovableproject.com' || h.endsWith('.lovableproject.com')) return false;
  if (h === 'lovableproject-dev.com' || h.endsWith('.lovableproject-dev.com')) return false;
  if (h === 'beta.lovable.dev' || h.endsWith('.beta.lovable.dev')) return false;
  if (new URLSearchParams(window.location.search).get('sw') === 'off') return false;
  return true;
}

async function removeAppWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.filter((r) => [r.active, r.waiting, r.installing].some((w) => w?.scriptURL.endsWith(APP_SW))).map((r) => r.unregister()));
}

export async function registerAppWorker() {
  if (!offlineAllowed()) { await removeAppWorker().catch(() => {}); return null; }
  return navigator.serviceWorker.register(APP_SW).catch(() => null);
}
