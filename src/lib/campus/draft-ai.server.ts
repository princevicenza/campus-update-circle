import { createOpenAI } from '@ai-sdk/openai';
import { Output, streamText } from 'ai';
import { z } from 'zod';

const ResultSchema = z.object({
  title: z.string().describe('Clear, factual headline, max 120 characters'),
  body: z.string().describe('Well-organised details in plain paragraphs'),
});

const INSTRUCTIONS = `You are an editor for Campus Pulse, an independent student-run news site for the OAU (Obafemi Awolowo University, Ile-Ife) community.
Turn the student's rough draft into a clear submission with a headline and details.
Rules: keep every fact from the draft and never invent names, dates, places, numbers or quotes. Use plain, friendly, neutral language. Put the most important information first (what, when, where, who). Remove insults, unverified accusations and private personal details (phone numbers, addresses) about other people. Do not add claims about OAU management. Keep the same language as the draft.`;

export type DraftResult = { title: string; body: string } | { error: string };

export async function draftToSubmission(draft: string): Promise<DraftResult> {
  const apiKey = process.env['LOVABLE_API_KEY'];
  if (!apiKey) return { error: 'The writing helper is not set up yet.' };
  const provider = createOpenAI({
    baseURL: 'https://ai.gateway.lovable.dev/v1',
    apiKey,
    headers: { 'Lovable-API-Key': apiKey, 'X-Lovable-AIG-SDK': 'vercel-ai-sdk' },
  });
  try {
    const result = streamText({
      // Packages pin slightly different provider type versions; runtime contract is identical.
      model: provider.responses('openai/gpt-6-astra') as unknown as Parameters<typeof streamText>[0]['model'],
      instructions: INSTRUCTIONS,
      messages: [{ role: 'user', content: draft }],
      output: Output.object({ schema: ResultSchema }),
      maxRetries: 0,
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: 'low',
          reasoningSummary: 'auto',
          store: false,
          include: ['reasoning.encrypted_content'],
        },
      },
    });
    const output = await result.output;
    return { title: output.title.slice(0, 200), body: output.body.slice(0, 15000) };
  } catch (err) {
    const status = (err as { statusCode?: number })?.statusCode;
    console.error('polishDraft failed', status, err);
    if (status === 429) return { error: 'The writing helper is busy. Please try again in a minute.' };
    if (status === 402 || status === 403) return { error: 'The writing helper is unavailable right now.' };
    return { error: 'Could not tidy your draft. Please try again.' };
  }
}
