export const UPDATES_SEEN_KEY = 'campulse-updates-seen';
export const UPDATES_PILL_KEY = 'campulse-updates-pill';
export const ONBOARDING_KEY = 'campulse-onboarding';

type P = { id: string; title: string; category: string; created_at: string };

/** Newest published posts first, max 5. */
export function latestUpdates<T extends P>(posts: T[], limit = 5): T[] {
  return [...posts].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
}

/** Posts newer than the last time the bell was opened. Never opened = all shown count. */
export function unreadCount(items: P[], seen: string | null): number {
  if (!seen) return items.length;
  const s = new Date(seen).getTime();
  return items.filter(p => new Date(p.created_at).getTime() > s).length;
}
