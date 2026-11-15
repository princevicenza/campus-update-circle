import { describe, it, expect } from 'vitest';
import { leitner, readiness, topicBreakdown, weakTopics } from '@/lib/campus/practice';

describe('practice extras', () => {
  it('missed flashcard returns to box 1 due in 1 day', () => { expect(leitner(4, false, 0)).toEqual({ box: 1, due: 86400000 }); });
  it('known flashcard moves up a box, capped at 5', () => { expect(leitner(5, true, 0).box).toBe(5); expect(leitner(2, true, 0)).toEqual({ box: 3, due: 4 * 86400000 }); });
  it('weak topics are those under 50%', () => {
    const q = (topic: string) => ({ q: '', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: '', source: '', topic });
    const s = topicBreakdown([q('Methods'), q('Methods'), q('Theory')], [1, 1, 0]);
    expect(weakTopics([s])).toEqual([{ topic: 'Methods', percent: 0 }]);
  });
  it('readiness shows marks needed for an A', () => { expect(readiness([{ percent: 58, phase: 1, created_at: '2026-01-01' }]).marksToA).toBe(12); });
});
