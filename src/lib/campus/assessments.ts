// Browser-safe helpers for lecturer tests: question text parsing and timing labels.
export type AssessmentMode = 'flexible' | 'window' | 'live';
export type AssessmentQuestion = { q: string; options: string[]; answer: number; explanation?: string };

/**
 * Parses pasted questions. Blank line between questions; options start with A) / B. etc;
 * mark the correct option with a leading * (e.g. "*C) Lagos").
 */
export function parseQuestions(text: string): { questions: AssessmentQuestion[]; errors: string[] } {
  const questions: AssessmentQuestion[] = []; const errors: string[] = [];
  text.replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).forEach((block, n) => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    const qLines: string[] = []; const options: string[] = []; let answer = -1;
    for (const l of lines) {
      const m = l.match(/^(\*?)\s*\(?([A-Ha-h])[).:]\s*(.+)$/);
      if (m && (options.length > 0 || qLines.length > 0)) { if (m[1]) answer = options.length; options.push(m[3]!.trim()); }
      else if (options.length === 0) qLines.push(l.replace(/^\d+[.)]\s*/, ''));
    }
    if (!qLines.length || options.length < 2) errors.push(`Question ${n + 1}: needs a question and at least 2 options.`);
    else if (answer < 0) errors.push(`Question ${n + 1}: mark the correct option with *.`);
    else questions.push({ q: qLines.join(' '), options, answer });
  });
  return { questions, errors };
}

export function modeLabel(mode: AssessmentMode, minutes: number) {
  if (mode === 'flexible') return `${minutes} min · take any time, one attempt`;
  if (mode === 'window') return `${minutes} min · within the set window, one attempt`;
  return 'Live · everyone starts and ends together';
}

/** Whether a student can start now, given the open/close times. */
export function availability(startsAt: string | null, endsAt: string | null, now = Date.now()): 'upcoming' | 'open' | 'closed' {
  if (startsAt && now < Date.parse(startsAt)) return 'upcoming';
  if (endsAt && now > Date.parse(endsAt)) return 'closed';
  return 'open';
}
