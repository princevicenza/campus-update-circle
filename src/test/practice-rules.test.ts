import { describe, expect, it } from 'vitest';
import { examSeconds, grade, scorePractice } from '@/lib/campus/practice';
const q = (answer: number) => ({ q: 'x', options: ['a', 'b', 'c', 'd'], answer, explanation: '', source: '' });
describe('practice scoring', () => {
  it('counts unanswered as missed', () => { expect(scorePractice([q(0), q(1)], [0, null])).toEqual({ correct: 1, total: 2, percent: 50, missed: [1] }); });
  it('gives one minute per exam question', () => { expect(examSeconds(10)).toBe(600); });
  it('uses OAU 70% A boundary', () => { expect(grade(70)).toMatch(/^A/); expect(grade(39)).toMatch(/^F/); });
});
