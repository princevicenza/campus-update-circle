// Browser-safe practice/exam types and scoring.
export type PracticeQuestion = { q: string; options: string[]; answer: number; explanation: string; source: string };
export type PracticeResult = { correct: number; total: number; percent: number; missed: number[] };

export function scorePractice(questions: PracticeQuestion[], picks: (number | null)[]): PracticeResult {
  const missed: number[] = [];
  questions.forEach((q, i) => { if (picks[i] !== q.answer) missed.push(i); });
  const correct = questions.length - missed.length;
  return { correct, total: questions.length, percent: questions.length ? Math.round((correct / questions.length) * 100) : 0, missed };
}

export function examSeconds(count: number) { return count * 60; }

export function grade(percent: number) {
  if (percent >= 70) return 'A — Excellent';
  if (percent >= 60) return 'B — Very good';
  if (percent >= 50) return 'C — Good';
  if (percent >= 45) return 'D — Fair';
  if (percent >= 40) return 'E — Pass';
  return 'F — Keep practising';
}
