import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const InputSchema = z.object({ draft: z.string().trim().min(20).max(8000) });

export const polishDraft = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const { draftToSubmission } = await import('./draft-ai.server');
    return draftToSubmission(data.draft);
  });
