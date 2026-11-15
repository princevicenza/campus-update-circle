// Browser-safe practice/exam types, scoring, adaptive phases and OAU 5.0 CGPA.
export type PracticeQuestion = { q: string; options: string[]; answer: number; explanation: string; source: string; topic?: string | undefined };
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

export type TopicStats = Record<string, { right: number; total: number }>;

/** Per-topic right/total from a finished test. */
export function topicBreakdown(questions: PracticeQuestion[], picks: (number | null)[]): TopicStats {
  const out: TopicStats = {};
  questions.forEach((q, i) => {
    const t = (q.topic || 'General').trim().slice(0, 60) || 'General';
    const s = out[t] ?? (out[t] = { right: 0, total: 0 });
    s.total++; if (picks[i] === q.answer) s.right++;
  });
  return out;
}

/** Topics under 50% across the given stats, weakest first. */
export function weakTopics(stats: TopicStats[]): { topic: string; percent: number }[] {
  const sum: TopicStats = {};
  for (const s of stats) for (const [t, v] of Object.entries(s)) { const c = sum[t] ?? (sum[t] = { right: 0, total: 0 }); c.right += v.right; c.total += v.total; }
  return Object.entries(sum).map(([topic, v]) => ({ topic, percent: Math.round((v.right / v.total) * 100) }))
    .filter(t => t.percent < 50).sort((a, b) => a.percent - b.percent);
}

/** Readiness 0-100: recent average (last 3, 70%), phase progress (20%), consistency of at least 3 attempts (10%). */
export function readiness(attempts: { percent: number; phase: number; created_at: string }[]) {
  if (!attempts.length) return { score: 0, marksToA: 70, label: 'Not started' };
  const recent = [...attempts].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  const avg = recent.reduce((s, a) => s + a.percent, 0) / recent.length;
  const phase = Math.max(...attempts.map(a => a.phase));
  const score = Math.round(avg * 0.7 + (phase / 4) * 20 + Math.min(attempts.length, 3) / 3 * 10);
  const marksToA = Math.max(0, 70 - Math.round(avg));
  const label = score >= 80 ? 'Exam ready' : score >= 60 ? 'Nearly there' : score >= 40 ? 'Building up' : 'Needs work';
  return { score, marksToA, label };
}

/** Leitner spaced repetition: right moves up a box (max 5), wrong goes back to box 1. Box n is due after 2^(n-1) days. */
export function leitner(box: number, right: boolean, now = Date.now()) {
  const next = right ? Math.min(5, box + 1) : 1;
  return { box: next, due: now + 2 ** (next - 1) * 86400000 };
}
