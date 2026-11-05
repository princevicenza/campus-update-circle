import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

type SoftResult = { sent: boolean; reason?: string };

// Sends the one-time welcome email to the signed-in student after they save
// their profile. Safe to call on every save — it only sends once.
export const sendWelcomeEmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SoftResult> => {
    const { supabase, userId, claims } = context;
    const email = (claims as Record<string, unknown>)['email'] as string | undefined;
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
