// Browser-safe ranking helpers shared by the server adviser and tests.
export type HandbookPage = { page: number; text: string };

const STOP = new Set(['the', 'and', 'for', 'what', 'which', 'should', 'can', 'are', 'how', 'that', 'this', 'with', 'from', 'have', 'take', 'pick', 'courses', 'course', 'level', 'department', 'my', 'about', 'tell', 'will', 'does']);

export function questionTerms(question: string) {
  return [...new Set((question.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter(t => !STOP.has(t)))];
}

/** Matches course codes like "SOC 201", "CSC301", "AXD 221". */
export const COURSE_CODE = /\b([A-Z]{2,4})\s?-?(\d{3})\b/g;

export function levelDigit(level: string) { return level.replace(/\D/g, '').charAt(0); }

export function rankPages(pages: HandbookPage[], question: string, level: string, limit = 6) {
  const terms = questionTerms(question);
  const digit = levelDigit(level);
  const levelWords = [`${digit}00 level`, `${digit}00l`, `part ${['', 'i', 'ii', 'iii', 'iv', 'v', 'vi'][Number(digit)] ?? ''} `];
  return pages
    .map(p => {
      const lower = p.text.toLowerCase();
      let score = terms.reduce((n, t) => n + Math.min(5, lower.split(t).length - 1), 0);
      const codes = [...p.text.matchAll(COURSE_CODE)];
      score += Math.min(12, codes.filter(m => (m[2] ?? '').startsWith(digit)).length);
      if (levelWords.some(w => lower.includes(w))) score += 6;
      return { ...p, score };
    })
    .filter(p => p.text.length > 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .sort((a, b) => a.page - b.page);
}

/** Course codes in an answer that do not appear anywhere in the supplied excerpts. */
export function unsupportedCodes(answer: string, excerpts: string) {
  const known = new Set([...excerpts.matchAll(COURSE_CODE)].map(m => (m[1] ?? '') + (m[2] ?? '')));
  return [...new Set([...answer.matchAll(COURSE_CODE)].map(m => (m[1] ?? '') + ' ' + (m[2] ?? '')))].filter(c => !known.has(c.replace(' ', '')));
}
