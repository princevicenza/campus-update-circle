import { createMiddleware, createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';

type SoftResult = { sent: boolean; reason?: string };

type SoftAuthContext = {
  supabase: SupabaseClient<Database> | null;
  userId: string | null;
  claims: Record<string, unknown> | null;
};

// Soft variant of requireSupabaseAuth for fire-and-forget email triggers.
// A missing/expired session must never turn a profile save into a 500 —
// the handler just skips the email instead.
const optionalSupabaseAuth = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const anonymous: SoftAuthContext = { supabase: null, userId: null, claims: null };
  const SUPABASE_URL = process.env['SUPABASE_URL'];
  const SUPABASE_PUBLISHABLE_KEY = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const request = getRequest();
  const authHeader = request?.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !token || token.split('.').length !== 3) {
    return next({ context: anonymous });
  }
  const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) {
    return next({ context: anonymous });
  }
  const authed: SoftAuthContext = {
    supabase,
    userId: data.claims.sub,
    claims: data.claims as Record<string, unknown>,
  };
  return next({ context: authed });
});

// Sends the one-time welcome email to the signed-in student after they save
// their profile. Safe to call on every save — it only sends once.
export const sendWelcomeEmail = createServerFn({ method: 'POST' })
  .middleware([optionalSupabaseAuth])
  .handler(async ({ context }): Promise<SoftResult> => {
    const { supabase, userId, claims } = context;
    if (!supabase || !userId || !claims) return { sent: false, reason: 'unauthorized' };
    const email = claims['email'] as string | undefined;
    if (!email) return { sent: false, reason: 'no_email' };

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (!profile) return { sent: false, reason: 'no_profile' };
    if ((profile as Record<string, unknown>)['welcome_email_sent_at']) {
      return { sent: false, reason: 'already_sent' };
    }

    try {
      const { sendTemplateEmail } = await import('@/lib/email-templates/send-email');
      const result = await sendTemplateEmail('welcome', email, {
        templateData: {
          name: profile.display_name,
          faculty: profile.faculty,
          department: profile.department,
          level: profile.level,
        },
        idempotencyKey: `welcome-${userId}`,
      });
      if (result.sent) {
        await supabase
          .from('profiles')
          .update({ welcome_email_sent_at: new Date().toISOString() } as never)
          .eq('id', userId);
      }
      return result;
    } catch (error) {
      // Domain still verifying or another send-side issue — never break the app flow.
      console.error('[email] welcome send failed', error);
      return { sent: false, reason: 'send_failed' };
    }
  });

// Editors/admins only: emails a student when their submission is published or rejected.
export const notifySubmissionStatus = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ postId: z.string().uuid(), status: z.enum(['published', 'rejected']) }))
  .handler(async ({ context, data }): Promise<SoftResult> => {
    const { supabase } = context;

    // Verify the caller holds an editorial role through the authenticated client (RLS).
    const { data: roles } = await supabase.from('user_roles').select('role');
    const isEditor = (roles ?? []).some((r) => r.role === 'editor' || r.role === 'admin');
    if (!isEditor) throw new Error('Not authorized');

    const { data: post } = await supabase
      .from('posts')
      .select('id,title,author_id,author_name,status')
      .eq('id', data.postId)
      .single();
    if (!post) return { sent: false, reason: 'not_found' };
    // Only email when the review actually landed in the state we are announcing.
    if (post.status !== data.status) return { sent: false, reason: 'status_mismatch' };

    try {
      // Privileged lookup of the author's email address — role verified above.
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: author } = await supabaseAdmin.auth.admin.getUserById(post.author_id);
      const email = author.user?.email;
      if (!email) return { sent: false, reason: 'no_email' };

      const { sendTemplateEmail } = await import('@/lib/email-templates/send-email');
      return await sendTemplateEmail('submission-status', email, {
        templateData: { name: post.author_name, title: post.title, status: data.status },
        idempotencyKey: `submission-${data.postId}-${data.status}`,
      });
    } catch (error) {
      console.error('[email] submission status send failed', error);
      return { sent: false, reason: 'send_failed' };
    }
  });
