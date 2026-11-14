import { academicDepartments } from './departments';

// Extra phrases students use for a department (browser-safe, no handbook text).
const aliases: Record<string, string[]> = {
  english: ['english', 'english language', 'english studies', 'literature in english'],
  sociology: ['sociology', 'anthropology'],
  economics: ['economics'],
  'political-science': ['political science', 'politics'],
  'international-relations': ['international relations'],
  'local-government': ['local government'],
  psychology: ['psychology'],
  geography: ['geography'],
  demography: ['demography', 'social statistics'],
  philosophy: ['philosophy'],
  music: ['music'],
  'religious-studies': ['religious studies', 'religion'],
  'medicine-surgery': ['medicine', 'mbbs', 'mbchb'],
  'dental-surgery': ['dentistry', 'dental surgery', 'bds'],
  microbiology: ['microbiology'],
  botany: ['botany'],
  architecture: ['architecture'],
  building: ['building'],
  'estate-management': ['estate management'],
  surveying: ['surveying', 'geoinformatics'],
  'fine-applied-arts': ['fine art', 'fine arts', 'applied arts'],
  'food-science': ['food science'],
  'nutrition-dietetics': ['nutrition and dietetics', 'dietetics'],
  'hotel-tourism': ['hotel management', 'tourism'],
  'agricultural-economics': ['agricultural economics', 'agric economics'],
  'agricultural-extension': ['agricultural extension', 'agric extension'],
  'animal-sciences': ['animal science', 'animal sciences'],
  'crop-production': ['crop production'],
  'community-health': ['community health'],
  'mental-health': ['mental health'],
  ophthalmology: ['ophthalmology'],
  anaesthesia: ['anaesthesia', 'anesthesia'],
  'agric-environmental-engineering': ['agricultural engineering', 'environmental engineering'],
};
const norm = (v: string) => ` ${v.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z]+/g, ' ').trim()} `;

/** Finds a department named in a question; longest matching phrase wins. Returns null when none is named. */
export function detectDepartment(question: string): string | null {
  const q = norm(question);
  let best: { id: string; len: number } | null = null;
  for (const d of academicDepartments) {
    const phrases = [d.name.replace(/\(.*?\)/g, ''), ...(aliases[d.id] ?? [])];
    for (const p of phrases) {
      const n = norm(p);
      if (n.trim().length > 2 && q.includes(n) && (!best || n.length > best.len)) best = { id: d.id, len: n.length };
    }
  }
  return best?.id ?? null;
}
