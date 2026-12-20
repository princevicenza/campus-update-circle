import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { starterQuestionsFor, type JambQuestion } from './jamb';

const GeneratedSchema = z.object({
  questions: z.array(
    z.object({
      subject: z.string(),
      topic: z.string().max(100),
      q: z.string().min(5),
      options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
      answer: z.number().int().min(0).max(3),
      explanation: z.string().min(5),
    }),
  ),
});

const BATCH_SIZE = 20;

const ExamTrackSchema = z.enum(['utme', 'post-utme', 'jupeb', 'ijmb', 'alevel']).default('utme');

const TRACK_LABELS: Record<z.infer<typeof ExamTrackSchema>, string> = {
  utme: 'JAMB UTME',
  'post-utme': 'OAU Post-UTME Screening',
  jupeb: 'JUPEB A-Level (Direct Entry)',
  ijmb: 'IJMB A-Level (Direct Entry)',
  alevel: 'Cambridge / GCE A-Level (Direct Entry)',
};

export const generateJambQuestions = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      subjects: z.array(z.string().min(2).max(60)).min(1).max(4),
      countPerSubject: z.number().int().min(3).max(60).default(5),
      official180: z.boolean().default(false),
      examTrack: ExamTrackSchema,
      university: z.string().max(120).default('Obafemi Awolowo University (OAU)'),
      topic: z.string().max(100).default(''),
      year: z.number().int().min(1980).max(2026).nullable().default(null),
      notes: z.string().max(40000).default(''),
      mode: z.enum(['practice', 'mock']).default('practice'),
    }),
  )
  .handler(async ({ data }): Promise<{ questions: JambQuestion[] }> => {
    const { generateGeminiText, GeminiError } = await import('./gemini.server');
    const trackLabel =
      data.examTrack === 'post-utme' && data.university
        ? `${data.university} Post-UTME Screening`
        : TRACK_LABELS[data.examTrack];

    const tasks: Array<{ subject: string; count: number; part: number }> = [];
    for (const subject of data.subjects) {
      const targetCount = data.official180
        ? data.examTrack === 'utme'
          ? subject === 'Use of English'
            ? 60
            : 40
          : data.examTrack === 'post-utme'
            ? data.countPerSubject
            : 40
        : data.countPerSubject;
      let part = 1;
      for (let left = targetCount; left > 0; left -= BATCH_SIZE) {
        tasks.push({ subject, count: Math.min(BATCH_SIZE, left), part: part++ });
      }
    }

    const settled = await Promise.allSettled(
      tasks.map(async ({ subject, count, part }) => {
        const depthNote =
          data.examTrack === 'jupeb' || data.examTrack === 'ijmb' || data.examTrack === 'alevel'
            ? 'Match official A-Level / first-year university syllabus rigor and depth.'
            : data.examTrack === 'post-utme'
              ? 'Match OAU Post-UTME fast-paced screening style (analytical reasoning + core subject mastery).'
              : 'Follow the official JAMB UTME syllabus.';
        const instructions = `You are a Nigerian ${trackLabel} examiner creating authentic ${subject} multiple-choice questions for candidates.
${depthNote}${data.notes ? ' Extract or adapt questions from the supplied Past Questions / study PDF text first.' : ''} Each question must have exactly 4 plausible options (A-D), one unambiguously correct answer index (0-3), a short syllabus topic name, and a clear 1-2 sentence explanation.
Return ONLY valid JSON matching: {"questions":[{"subject":"${subject}","topic":string,"q":string,"options":[string,string,string,string],"answer":0|1|2|3,"explanation":string}]}.`;

        const input = `Subject: ${subject}
Exam Track: ${trackLabel}
Mode: ${data.mode === 'mock' ? `Timed ${trackLabel} Mock Exam` : 'Topic Practice Drill'}
Batch ${part} — cover distinct syllabus sub-topics.
${data.year ? `Style / Year focus: ${trackLabel} ${data.year}\n` : ''}${data.topic ? `Focus topic: ${data.topic}\n` : ''}Number of questions: ${count}
${data.notes ? `Uploaded Past Questions / Notes text:\n${JSON.stringify(data.notes)}\n` : ''}Generate ${count} distinct questions.`;

        const text = await generateGeminiText({
          instructions,
          input,
          maxOutputTokens: 7000,
        });
        const slice = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1) || '{}';
        const parsed = GeneratedSchema.safeParse(JSON.parse(slice));
        if (!parsed.success) return [] as JambQuestion[];
        return parsed.data.questions.slice(0, count).map((q, idx) => ({
          id: `ai-${data.examTrack}-${subject.toLowerCase().replace(/[^a-z0-9]/g, '')}-${part}-${Date.now()}-${idx}`,
          subject,
          topic: q.topic,
          year: data.year ?? undefined,
          examDate: data.notes
            ? 'From uploaded Past Questions PDF'
            : data.year
              ? `${trackLabel} · ${data.year}`
              : trackLabel,
          sourceKind: 'ai' as const,
          q: q.q,
          options: q.options,
          answer: q.answer as 0 | 1 | 2 | 3,
          explanation: q.explanation,
        }));
      }),
    );

    const questions = settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
    if (!questions.length) {
      throw new GeminiError('Could not generate JAMB questions right now. Try the built-in practice bank instead.', 503);
    }
    return { questions };
  });

const SLUG_MAP: Record<string, string> = {
  'Use of English': 'english',
  Mathematics: 'mathematics',
  Physics: 'physics',
  Chemistry: 'chemistry',
  Biology: 'biology',
  Economics: 'economics',
  Government: 'government',
  'Literature in English': 'literature',
  'Christian Religious Studies': 'crk',
  Commerce: 'commerce',
  'Principles of Accounting': 'accounting',
  Geography: 'geography',
};

type RawPastQuestion = {
  id?: number | string;
  question?: string;
  text?: string;
  option?: { a?: string; b?: string; c?: string; d?: string; A?: string; B?: string; C?: string; D?: string };
  options?: { a?: string; b?: string; c?: string; d?: string; A?: string; B?: string; C?: string; D?: string } | string[];
  answer?: string | number;
  correctAnswer?: string | number;
  solution?: string;
  explanation?: string;
  section?: string;
  examyear?: string | number;
  year?: string | number;
};

function mapRawQuestions(
  rows: RawPastQuestion[],
  provider: string,
  subject: string,
  limit: number,
  fallbackYear: number | null,
): JambQuestion[] {
  const mapped: JambQuestion[] = [];
  for (const r of rows) {
    if (mapped.length >= limit) break;
    let opts: [string, string, string, string] | null = null;
    const objOpts = r.option ?? (!Array.isArray(r.options) ? r.options : undefined);
    const a = objOpts?.a ?? objOpts?.A;
    const b = objOpts?.b ?? objOpts?.B;
    const c = objOpts?.c ?? objOpts?.C;
    const d = objOpts?.d ?? objOpts?.D;
    if (a && b && c && d) {
      opts = [a, b, c, d];
    } else if (Array.isArray(r.options) && r.options.length >= 4) {
      opts = [r.options[0]!, r.options[1]!, r.options[2]!, r.options[3]!];
    }
    const qText = r.question ?? r.text;
    if (!qText || !opts) continue;
    const rawAns = String(r.answer ?? r.correctAnswer ?? '').trim().toLowerCase();
    const ansIdx = ['a', 'b', 'c', 'd'].includes(rawAns)
      ? ['a', 'b', 'c', 'd'].indexOf(rawAns)
      : Number.isInteger(Number(rawAns)) && Number(rawAns) >= 0 && Number(rawAns) <= 3
        ? Number(rawAns)
        : -1;
    if (ansIdx < 0) continue;
    const yr = Number(r.examyear ?? r.year) || fallbackYear || undefined;
    mapped.push({
      id: `${provider}-${subject.toLowerCase().replace(/[^a-z0-9]/g, '')}-${r.id ?? mapped.length}`,
      subject,
      topic: r.section?.trim() || 'Official UTME Past Question',
      year: yr,
      examDate: yr ? `JAMB UTME ${yr}` : 'JAMB UTME Past Question',
      sourceKind: 'past',
      q: qText.replace(/<[^>]+>/g, '').trim(),
      options: opts,
      answer: ansIdx as 0 | 1 | 2 | 3,
      explanation: (r.solution || r.explanation || 'Verified official JAMB UTME past question answer.')
        .replace(/<[^>]+>/g, '')
        .trim(),
    });
  }
  return mapped;
}

async function tryAloc(
  subjects: string[],
  countFor: (subject: string) => number,
  year: number | null,
): Promise<JambQuestion[]> {
  const token = process.env['ALOC_ACCESS_TOKEN']?.trim();
  if (!token) return [];
  const isStation = token.startsWith('aloc_');
  const results = await Promise.all(
    subjects.map(async (subject) => {
      const slug = SLUG_MAP[subject];
      if (!slug) return [] as JambQuestion[];
      const target = countFor(subject);
      if (isStation) {
        const seen = new Set<string>();
        const collected: JambQuestion[] = [];
        let cursor: string | null = null;
        for (let pass = 0; pass < 4 && collected.length < target; pass++) {
          const need = Math.min(15, target - collected.length);
          const params = new URLSearchParams({
            subject: slug,
            examType: 'jamb',
            limit: String(need),
          });
          if (year) params.set('year', String(year));
          if (cursor) params.set('cursor', cursor);
          const res = await fetch(`https://dev.aloc.com.ng/api/v1/questions?${params.toString()}`, {
            headers: { Accept: 'application/json', 'X-API-Key': token },
          }).catch(() => null);
          if (!res?.ok) break;
          const body = (await res.json().catch(() => ({}))) as {
            data?: RawPastQuestion[];
            pagination?: { nextCursor?: string | null; hasMore?: boolean };
          };
          const batch = mapRawQuestions(Array.isArray(body.data) ? body.data : [], 'aloc', subject, need, year);
          for (const q of batch) {
            if (!seen.has(q.id)) {
              seen.add(q.id);
              collected.push(q);
            }
          }
          cursor = body.pagination?.nextCursor ?? null;
          if (!body.pagination?.hasMore || !cursor || batch.length === 0) break;
        }
        return collected.slice(0, target);
      }
      const params = new URLSearchParams({ subject: slug, type: 'utme' });
      if (year) params.set('year', String(year));
      const res = await fetch(`https://questions.aloc.com.ng/api/v2/m?${params.toString()}`, {
        headers: { Accept: 'application/json', AccessToken: token },
      }).catch(() => null);
      if (!res?.ok) return [] as JambQuestion[];
      const body = (await res.json().catch(() => ({}))) as { data?: RawPastQuestion[] };
      return mapRawQuestions(Array.isArray(body.data) ? body.data : [], 'aloc', subject, target, year);
    }),
  );
  return results.flat();
}

async function trySdash(
  subjects: string[],
  countFor: (subject: string) => number,
  year: number | null,
  examType: 'utme' | 'post-utme' = 'utme',
): Promise<JambQuestion[]> {
  const token = process.env['SDASH_ACCESS_TOKEN']?.trim();
  if (!token) return [];
  const results = await Promise.all(
    subjects.map(async (subject) => {
      const slug = SLUG_MAP[subject];
      if (!slug) return [] as JambQuestion[];
      const target = countFor(subject);
      const safeLimit = Math.min(40, target);
      const params = new URLSearchParams({ subject: slug, type: examType, limit: String(safeLimit), sort: 'random' });
      if (year) params.set('year', String(year));
      for (const base of ['https://sdashapi.com/api/v1/q', 'https://www.sdashapi.com/api/v4/q']) {
        const res = await fetch(`${base}?${params.toString()}`, {
          headers: { Accept: 'application/json', AccessToken: token },
        }).catch(() => null);
        if (!res?.ok) continue;
        const body = (await res.json().catch(() => ({}))) as { data?: RawPastQuestion[] | RawPastQuestion };
        const rows = Array.isArray(body.data) ? body.data : body.data ? [body.data] : [];
        const mapped = mapRawQuestions(rows, 'sdash', subject, safeLimit, year);
        if (mapped.length > 0) return mapped;
      }
      return [] as JambQuestion[];
    }),
  );
  return results.flat();
}

async function tryMyQuest(
  subjects: string[],
  countFor: (subject: string) => number,
  year: number | null,
): Promise<JambQuestion[]> {
  const token = process.env['MYQUEST_API_KEY']?.trim();
  if (!token) return [];
  const results = await Promise.all(
    subjects.map(async (subject) => {
      const slug = SLUG_MAP[subject];
      if (!slug) return [] as JambQuestion[];
      const target = countFor(subject);
      const res = await fetch('https://api.myquest.com.ng/api/questions?get=question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ exam: 'JAMB', subject: slug, ...(year ? { exam_year_id: String(year) } : {}) }),
      }).catch(() => null);
      if (!res?.ok) return [] as JambQuestion[];
      const body = (await res.json().catch(() => ({}))) as { data?: RawPastQuestion[] };
      return mapRawQuestions(Array.isArray(body.data) ? body.data : [], 'myquest', subject, target, year);
    }),
  );
  return results.flat();
}

export type PastQuestionsSource = 'aloc' | 'sdash' | 'myquest' | 'gemini' | 'starter';

export const fetchPastJambQuestions = createServerFn({ method: 'POST' })
  .inputValidator(
    z.object({
      subjects: z.array(z.string().min(2).max(60)).min(1).max(4),
      countPerSubject: z.number().int().min(3).max(60).default(40),
      official180: z.boolean().default(false),
      examTrack: ExamTrackSchema,
      university: z.string().max(120).default('Obafemi Awolowo University (OAU)'),
      year: z.number().int().min(1980).max(2026).nullable().default(null),
      topic: z.string().max(100).default(''),
    }),
  )
  .handler(async ({ data }): Promise<{ questions: JambQuestion[]; source: PastQuestionsSource }> => {
    const trackLabel =
      data.examTrack === 'post-utme' && data.university
        ? `${data.university} Post-UTME`
        : TRACK_LABELS[data.examTrack];
    const countFor = (subject: string) =>
      data.official180
        ? data.examTrack === 'utme'
          ? subject === 'Use of English'
            ? 60
            : 40
          : data.examTrack === 'post-utme'
            ? data.countPerSubject
            : 40
        : data.countPerSubject;

    if (data.examTrack === 'utme') {
      // 1. ALOC -> 2. SdashAPI -> 3. MyQuest API -> 4. Gemini AI -> 5. Built-in Starter Bank
      const aloc = await tryAloc(data.subjects, countFor, data.year);
      if (aloc.length) return { questions: aloc, source: 'aloc' };

      const sdash = await trySdash(data.subjects, countFor, data.year, 'utme');
      if (sdash.length) return { questions: sdash, source: 'sdash' };

      const myquest = await tryMyQuest(data.subjects, countFor, data.year);
      if (myquest.length) return { questions: myquest, source: 'myquest' };
    } else if (data.examTrack === 'post-utme') {
      const sdash = await trySdash(data.subjects, countFor, data.year, 'post-utme');
      if (sdash.length) return { questions: sdash, source: 'sdash' };
    }

    if (process.env['GEMINI_API_KEY']) {
      try {
        const { generateGeminiText } = await import('./gemini.server');
        const perSubj = await Promise.all(
          data.subjects.map(async (subject) => {
            const count = Math.min(25, countFor(subject));
            const text = await generateGeminiText({
              instructions: `You are a Nigerian ${trackLabel} examiner creating authentic ${subject} multiple-choice questions. Return ONLY JSON: {"questions":[{"subject":"${subject}","topic":string,"q":string,"options":[string,string,string,string],"answer":0|1|2|3,"explanation":string}]}.`,
              input: `Subject: ${subject}\nExam Track: ${trackLabel}\n${data.year ? `Year style: ${trackLabel} ${data.year}\n` : ''}${data.topic ? `Topic: ${data.topic}\n` : ''}Generate ${count} questions.`,
              maxOutputTokens: 6000,
            });
            const slice = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1) || '{}';
            const parsed = GeneratedSchema.safeParse(JSON.parse(slice));
            if (!parsed.success) return [] as JambQuestion[];
            return parsed.data.questions.slice(0, count).map((q, idx) => ({
              id: `gemini-${data.examTrack}-${subject.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}-${idx}`,
              subject,
              topic: q.topic,
              year: data.year ?? undefined,
              examDate: data.year ? `${trackLabel} · ${data.year}` : trackLabel,
              sourceKind: 'ai' as const,
              q: q.q,
              options: q.options,
              answer: q.answer as 0 | 1 | 2 | 3,
              explanation: q.explanation,
            }));
          }),
        );
        const aiQs = perSubj.flat();
        if (aiQs.length) return { questions: aiQs, source: 'gemini' };
      } catch {
        // fall through to starter bank
      }
    }

    const starter = starterQuestionsFor(data.subjects, data.topic, data.countPerSubject, data.year);
    return {
      questions: starter.length ? starter : starterQuestionsFor(data.subjects, '', data.countPerSubject, null),
      source: 'starter',
    };
  });
