import { rankPages, type HandbookPage } from './handbook-search';

type Handbook = { sources: string[]; pages: (HandbookPage & { source: string })[] };
const loaders = import.meta.glob<Handbook>('./handbooks/*.server.json', { import: 'default' });

export async function loadHandbook(id: string) {
  const load = loaders[`./handbooks/${id}.server.json`];
  if (!load) throw new Error('That department handbook is not available yet.');
  return load();
}

export async function handbookContext(id: string, level: string, question: string) {
  const book = await loadHandbook(id);
  const ranked = rankPages(book.pages, question, level, 6) as (HandbookPage & { source: string; score: number })[];
  const excerpts = ranked.map(p => ({ source: p.source, page: p.page, text: p.text.slice(0, 4500) }));
  return { excerpts, text: excerpts.map(e => e.text).join('\n') };
}
