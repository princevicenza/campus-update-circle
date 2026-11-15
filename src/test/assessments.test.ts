import { describe, expect, it } from 'vitest';
import { availability, parseQuestions } from '@/lib/campus/assessments';

describe('lecturer tests', () => {
  it('parses the starred correct option', () => {
    const { questions, errors } = parseQuestions('1. Capital of Osun?\nA) Ibadan\n*B) Osogbo\nC) Ife\n\nWho founded OAU?\n*A. Awolowo\nB. Azikiwe');
    expect(errors).toEqual([]);
    expect(questions[0]).toMatchObject({ q: 'Capital of Osun?', answer: 1, options: ['Ibadan', 'Osogbo', 'Ife'] });
    expect(questions[1]!.answer).toBe(0);
  });
  it('rejects a question with no marked answer', () => {
    expect(parseQuestions('Q?\nA) x\nB) y').errors).toHaveLength(1);
  });
  it('7pm–10pm window is closed before 7pm and after 10pm', () => {
    const s = '2026-11-20T19:00:00+01:00', e = '2026-11-20T22:00:00+01:00';
    expect(availability(s, e, Date.parse('2026-11-20T18:59:00+01:00'))).toBe('upcoming');
    expect(availability(s, e, Date.parse('2026-11-20T20:00:00+01:00'))).toBe('open');
    expect(availability(s, e, Date.parse('2026-11-20T22:01:00+01:00'))).toBe('closed');
  });
});
