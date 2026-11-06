export const VISIT_SESSION_KEY = 'campulse-visit-session';
export const VISIT_IDLE_MS = 30 * 60 * 1000;
export function visitSession(raw: string | null, now: number, makeId: () => string) {
  if (raw) {
    try {
      const previous = JSON.parse(raw) as { id?: unknown; lastActive?: unknown };
      if (typeof previous.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(previous.id) && typeof previous.lastActive === 'number' && now >= previous.lastActive && now - previous.lastActive < VISIT_IDLE_MS) {
        return { id: previous.id, lastActive: now };
      }
    } catch { /* Invalid browser storage starts a fresh visit. */ }
  }
  return { id: makeId(), lastActive: now };
}