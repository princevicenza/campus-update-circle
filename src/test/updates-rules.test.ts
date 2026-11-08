import { describe, it, expect } from 'vitest';
import { latestUpdates, unreadCount } from '@/lib/campus/updates-feed';
const p = (id: string, d: string) => ({ id, title: id, category: 'News', created_at: d });
describe('updates bell', () => {
  it('counts only stories newer than last opened', () => {
    const items = latestUpdates([p('a', '2026-11-01'), p('b', '2026-11-08'), p('c', '2026-11-05')]);
    expect(items[0]?.id).toBe('b');
    expect(unreadCount(items, '2026-11-04')).toBe(2);
    expect(unreadCount(items, '2026-11-08')).toBe(0);
  });
});
