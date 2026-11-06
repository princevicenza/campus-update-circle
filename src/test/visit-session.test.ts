import { describe, expect, it } from 'vitest';
import { visitSession, VISIT_IDLE_MS } from '@/lib/campus/visit-session';
const oldId = '11111111-1111-4111-8111-111111111111';
const newId = '22222222-2222-4222-8222-222222222222';
describe('running website visit counting', () => {
  it('reuses a visit across navigation and reloads instead of increasing the total', () => {
    expect(visitSession(JSON.stringify({ id: oldId, lastActive: 1000 }), 2000, () => newId).id).toBe(oldId);
  });
  it('counts a returning visit after thirty minutes of inactivity', () => {
    expect(visitSession(JSON.stringify({ id: oldId, lastActive: 1000 }), 1000 + VISIT_IDLE_MS, () => newId).id).toBe(newId);
  });
  it('starts a first visit without storing a user identity', () => {
    expect(visitSession(null, 1000, () => newId)).toEqual({ id: newId, lastActive: 1000 });
  });
});