import { describe, it, expect } from 'vitest';
import { isClosed } from '@/lib/campus/portal';
const now = new Date('2026-11-08T12:00:00Z');
describe('closing rules', () => {
  it('opportunity closes after its deadline', () => {
    expect(isClosed({ category: 'Opportunities', deadline: '2026-11-07T00:00:00Z' }, now)).toBe(true);
    expect(isClosed({ category: 'Opportunities', deadline: '2026-11-09T00:00:00Z' }, now)).toBe(false);
  });
  it('opportunity without deadline stays open', () => {
    expect(isClosed({ category: 'Opportunities', deadline: null }, now)).toBe(false);
  });
  it('event closes after its date', () => {
    expect(isClosed({ category: 'Events', event_date: '2026-11-08T10:00:00Z' }, now)).toBe(true);
  });
});
