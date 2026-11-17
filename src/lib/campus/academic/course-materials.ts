// Official course-material notices from student societies, matched by course code.
export const scsnNotice = 'SCSN (OAU Chapter) manual sales: from Tuesday 17 November 2026, 10:00 a.m.–4:00 p.m. daily, White House basement (Chemistry Department ground floor). Orders and collection go through your Class Representative only — no individual purchases.';

export const chemistryPackages = [
  { codes: ['CHM 101', 'CHM 107'], price: 15000, items: 'CHM 101 Solved Past Questions, CHM 107 Databook, Laboratory Handbook, Tutorial Book, nose masks and hand gloves' },
  { codes: ['CHM 211', 'CHM 207'], price: 12000, items: 'CHM 211 Solved Past Questions, CHM 207 Databook, nose masks and hand gloves' },
  { codes: ['CHM 211', 'CHM 213', 'CHM 207'], price: 17000, items: 'CHM 211 & CHM 213 Solved Past Questions, CHM 207 Databook, nose masks and hand gloves' },
];

export function courseMaterialsNote(question: string): string {
  const asked = new Set((question.toUpperCase().match(/CHM\s*\d{3}/g) ?? []).map(c => c.replace(/CHM\s*/, 'CHM ')));
  if (!asked.size) return '';
  const hits = chemistryPackages.filter(p => p.codes.some(c => asked.has(c)));
  if (!hits.length) return '';
  return `\n\nCourse materials (SCSN notice):\n${hits.map(p => `• ${p.codes.join(' + ')} package — ₦${p.price.toLocaleString('en-NG')}: ${p.items}`).join('\n')}\n${scsnNotice}`;
}
