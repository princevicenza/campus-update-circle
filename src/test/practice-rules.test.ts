import { describe, expect, it } from 'vitest';
import { examSeconds, grade, scorePractice } from '@/lib/campus/practice';
const q = (answer: number) => ({ q: 'x', options: ['a', 'b', 'c', 'd'], answer, explanation: '', source: '' });
describe('practice scoring', () => {
  it('counts unanswered as missed', () => { expect(scorePractice([q(0), q(1)], [0, null])).toEqual({ correct: 1, total: 2, percent: 50, missed: [1] }); });
  it('gives one minute per exam question', () => { expect(examSeconds(10)).toBe(600); });
  it('uses OAU 70% A boundary', () => { expect(grade(70)).toMatch(/^A/); expect(grade(39)).toMatch(/^F/); });
});

import { computeCgpa, gradeInfo, nextPhase } from '@/lib/campus/practice';
describe('adaptive phases and CGPA', () => {
  it('70%+ moves up a phase', () => expect(nextPhase(1, 70)).toEqual({ phase: 2, stepUp: false }));
  it('low score stays in phase but steps up', () => expect(nextPhase(2, 30)).toEqual({ phase: 2, stepUp: true }));
  it('OAU points: 70=A5, 60=B4, 45=D2, 39=F0', () => {
    expect([70, 60, 45, 39].map(p => gradeInfo(p).point)).toEqual([5, 4, 2, 0]);
  });
  it('CGPA weights by units using latest attempt', () => {
    const r = computeCgpa([
      { course_code: 'SOC 201', percent: 30, credit_units: 3, created_at: '2026-01-01' },
      { course_code: 'soc 201', percent: 75, credit_units: 3, created_at: '2026-02-01' },
      { course_code: 'SOC 203', percent: 55, credit_units: 2, created_at: '2026-02-01' },
    ]);
    expect(r.cgpa).toBe(4.2); expect(r.degreeClass).toBe('Second Class Upper');
  });
});
