import curriculum from './agricultural-extension.server.json';

export const academicLevels = ['100L', '200L', '300L', '400L', '500L'] as const;
export function coursesForLevel(level: string) {
  const key = level.replace(/L$/i, '');
  const entry = Object.entries(curriculum.levels).find(([k]) => k === key);
  if (!entry) throw new Error('Choose a level from 100L to 500L.');
  return entry[1];
}
export function courseListAnswer(level: string) {
  const statuses: Record<string, string> = { C: 'Compulsory', R: 'Required', E: 'Elective' };
  const courses = coursesForLevel(level);
  return `Agricultural Extension — ${level}\n\n${courses.map(c => `${c.code} — ${c.title} · ${c.units} unit${c.units === 1 ? '' : 's'} · ${statuses[c.status] ?? 'Status not stated'} (p. ${c.page})`).join('\n')}\n\nSource: Agricultural-Extension.pdf, course structure, pp. ${[...new Set(courses.map(c => c.page))].join(', ')}.\n\nThis supplementary curriculum does not establish the current OAU registration schedule, semester allocation or prerequisites. Confirm your final choices with your departmental adviser; Required is distinct from Elective.`;
}
export function curriculumContext(level: string, question: string) {
  const terms = question.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  const ranked = curriculum.pages.filter(p => p.page >= 5).map(p => ({ ...p, score: terms.reduce((n, term) => n + (p.text.toLowerCase().includes(term) ? 1 : 0), 0) })).sort((a, b) => b.score - a.score).slice(0, 5);
  return JSON.stringify({ source: curriculum.source, notes: curriculum.notes, level, courses: coursesForLevel(level), excerpts: ranked.map(({ page, text }) => ({ page, text })) });
}