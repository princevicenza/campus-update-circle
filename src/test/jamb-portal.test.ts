import { describe, it, expect } from 'vitest';
import {
  estimateOauAggregate,
  jambCoachFeedback,
  OAU_COURSE_TARGETS,
  scoreJambMock,
  starterQuestionsFor,
  type JambQuestion,
} from '@/lib/campus/jamb';

const sampleQuestions: JambQuestion[] = [
  {
    id: '1',
    subject: 'Use of English',
    topic: 'Concord',
    q: 'Q1',
    options: ['a', 'b', 'c', 'd'],
    answer: 1,
    explanation: 'exp1',
  },
  {
    id: '2',
    subject: 'Use of English',
    topic: 'Lexis',
    q: 'Q2',
    options: ['a', 'b', 'c', 'd'],
    answer: 0,
    explanation: 'exp2',
  },
  {
    id: '3',
    subject: 'Mathematics',
    topic: 'Indices',
    q: 'Q3',
    options: ['a', 'b', 'c', 'd'],
    answer: 2,
    explanation: 'exp3',
  },
];

describe('JAMB portal scoring and helpers', () => {
  it('scores each subject out of 100 and totals across subjects', () => {
    const result = scoreJambMock(sampleQuestions, [1, 2, 2]);
    expect(result.bySubject).toEqual([
      { subject: 'Use of English', correct: 1, total: 2, score: 50 },
      { subject: 'Mathematics', correct: 1, total: 1, score: 100 },
    ]);
    expect(result.totalScore).toBe(150);
    expect(result.maxScore).toBe(200);
    expect(result.missedIndexes).toEqual([1]);
  });

  it('estimates OAU 100-point aggregate from UTME, O-Level grades, and Post-UTME', () => {
    const agg = estimateOauAggregate(280, ['A1', 'A1', 'B2', 'B3', 'B3'], 80);
    expect(agg.utmePart).toBe(35);
    expect(agg.oLevelPart).toBe(36);
    expect(agg.postPart).toBe(8);
    expect(agg.total).toBe(79);
  });

  it('provides starter questions for chosen JAMB subjects and filters by year', () => {
    const qs = starterQuestionsFor(['Use of English', 'Physics'], '', 5);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.every((q) => ['Use of English', 'Physics'].includes(q.subject))).toBe(true);
    expect(qs.every((q) => typeof q.year === 'number' && !!q.examDate)).toBe(true);

    const qs2023 = starterQuestionsFor(['Use of English', 'Physics'], '', 5, 2023);
    expect(qs2023.length).toBeGreaterThan(0);
    expect(qs2023.every((q) => q.year === 2023)).toBe(true);
  });

  it('includes Use of English as first subject in all OAU course presets across all 12 faculties', () => {
    expect(OAU_COURSE_TARGETS.every((c) => c.subjects[0] === 'Use of English')).toBe(true);
    const faculties = new Set(OAU_COURSE_TARGETS.map((c) => c.faculty));
    expect(faculties.size).toBe(12);
  });

  it('includes The Lekki Headmaster novel questions', () => {
    const novelQs = starterQuestionsFor(['Use of English'], 'The Lekki Headmaster (JAMB Novel)', 5);
    expect(novelQs.length).toBeGreaterThanOrEqual(3);
  });

  it('returns encouraging feedback tiers', () => {
    expect(jambCoachFeedback(285, 260)).toMatch(/Outstanding/i);
    expect(jambCoachFeedback(180, 260)).toMatch(/Keep building/i);
  });
});
