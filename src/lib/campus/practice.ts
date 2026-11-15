// Browser-safe practice/exam types, scoring, adaptive phases and OAU 5.0 CGPA.
export type PracticeQuestion = { q: string; options: string[]; answer: number; explanation: string; source: string };
export type PracticeResult = { correct: number; total: number; percent: number; missed: number[] };

export function scorePractice(questions: PracticeQuestion[], picks: (number | null)[]): PracticeResult {
  const missed: number[] = [];
  questions.forEach((q, i) => { if (picks[i] !== q.answer) missed.push(i); });
  const correct = questions.length - missed.length;
  return { correct, total: questions.length, percent: questions.length ? Math.round((correct / questions.length) * 100) : 0, missed };
}

/** Seconds for a timed test; default OAU CBT pace is 1 minute per question. */
export function examSeconds(count: number, secondsPerQuestion = 60) { return count * secondsPerQuestion; }

export function gradeInfo(percent: number): { letter: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'; point: number } {
  if (percent >= 70) return { letter: 'A', point: 5 };
  if (percent >= 60) return { letter: 'B', point: 4 };
  if (percent >= 50) return { letter: 'C', point: 3 };
  if (percent >= 45) return { letter: 'D', point: 2 };
  if (percent >= 40) return { letter: 'E', point: 1 };
  return { letter: 'F', point: 0 };
}

export function grade(percent: number) {
  const labels = { A: 'Excellent', B: 'Very good', C: 'Good', D: 'Fair', E: 'Pass', F: 'Keep practising' } as const;
  const { letter } = gradeInfo(percent);
  return `${letter} — ${labels[letter]}`;
}

export const PHASES = [
  { n: 1, name: 'Foundations', brief: 'definitions, core principles and key facts' },
  { n: 2, name: 'Application', brief: 'applying concepts to scenarios and Nigerian campus case studies' },
  { n: 3, name: 'Mastery', brief: 'multi-step reasoning, close distractors and subtle distinctions' },
  { n: 4, name: 'Exam blitz', brief: 'full university exam standard, the hardest past-question style' },
] as const;

/** High score (70%+) moves up a full phase; otherwise stay in phase but step a little harder. */
export function nextPhase(phase: number, percent: number): { phase: number; stepUp: boolean } {
  if (percent >= 70) return { phase: Math.min(4, phase + 1), stepUp: phase >= 4 };
  return { phase, stepUp: true };
}

export function coachMessage(percent: number) {
  if (percent >= 70) return 'Brilliant work! Keep learning and come back — your next test will be harder so you stay exam-ready.';
  if (percent >= 50) return 'Solid effort. Review the corrections below, revise your weak topics, then come back — the next test steps up a little.';
  return "Don't be discouraged — every champion started here. Read your notes, focus on the corrections below, and come back for another test once you have prepared. The next one will be a little harder to build your strength.";
}

export type AttemptLike = { course_code: string; percent: number; credit_units: number; created_at: string };

/** Uses each course's most recent attempt. CGPA = total quality points / total credit units. */
export function computeCgpa(attempts: AttemptLike[]) {
  const latest = new Map<string, AttemptLike>();
  for (const a of attempts) {
    const key = a.course_code.trim().toUpperCase();
    const cur = latest.get(key);
    if (!cur || a.created_at > cur.created_at) latest.set(key, a);
  }
  let tcu = 0, tqp = 0;
  const courses = [...latest.entries()].map(([code, a]) => {
    const g = gradeInfo(a.percent);
    tcu += a.credit_units; tqp += g.point * a.credit_units;
    return { code, percent: a.percent, units: a.credit_units, letter: g.letter, point: g.point };
  });
  const cgpa = tcu ? Math.round((tqp / tcu) * 100) / 100 : 0;
  return { courses, tcu, tqp, cgpa, degreeClass: degreeClass(cgpa) };
}

export function degreeClass(cgpa: number) {
  if (cgpa >= 4.5) return 'First Class';
  if (cgpa >= 3.5) return 'Second Class Upper';
  if (cgpa >= 2.4) return 'Second Class Lower';
  if (cgpa >= 1.5) return 'Third Class';
  if (cgpa >= 1.0) return 'Pass';
  return 'Below pass';
}
