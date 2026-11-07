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

const VIEW_MILESTONES = [10, 50, 100, 250, 500, 1000, 5000, 10000];

// Emails a blog author about a like, comment, or view milestone. Every event is
// re-checked in the database so callers cannot trigger fake alerts.
export const notifyBlogActivity = createServerFn({ method: 'POST' })
  .middleware([optionalSupabaseAuth])
  .inputValidator(z.object({ postId: z.string().uuid(), kind: z.enum(['like', 'comment', 'views']), commentId: z.string().uuid().optional() }))
  .handler(async ({ context, data }): Promise<SoftResult> => {
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: post } = await supabaseAdmin.from('posts').select('id,title,author_id,author_name,category,status,views').eq('id', data.postId).maybeSingle();
      if (!post || post.category !== 'Blog' || post.status !== 'published') return { sent: false, reason: 'not_blog' };

      let actor = '', comment = '', key = '';
      if (data.kind === 'views') {
        if (!VIEW_MILESTONES.includes(post.views)) return { sent: false, reason: 'no_milestone' };
        key = `blog-views-${post.id}-${post.views}`;
      } else {
        const userId = context.userId;
        if (!userId) return { sent: false, reason: 'unauthorized' };
        if (userId === post.author_id) return { sent: false, reason: 'self' };
        if (data.kind === 'like') {
          const { data: like } = await supabaseAdmin.from('post_likes').select('user_id').eq('post_id', post.id).eq('user_id', userId).maybeSingle();
          if (!like) return { sent: false, reason: 'no_like' };
          key = `blog-like-${post.id}-${userId}`;
        } else {
          if (!data.commentId) return { sent: false, reason: 'no_comment' };
          const { data: c } = await supabaseAdmin.from('comments').select('id,author_id,body,author_name').eq('id', data.commentId).eq('post_id', post.id).maybeSingle();
          if (!c || c.author_id !== userId) return { sent: false, reason: 'no_comment' };
          comment = c.body.slice(0, 280); actor = c.author_name;
          key = `blog-comment-${c.id}`;
        }
        if (!actor) {
          const { data: p } = await supabaseAdmin.from('profiles').select('display_name').eq('id', userId).maybeSingle();
          actor = p?.display_name || 'A student';
        }
      }

      const { data: author } = await supabaseAdmin.auth.admin.getUserById(post.author_id);
      const email = author.user?.email;
      if (!email) return { sent: false, reason: 'no_email' };
      const { sendTemplateEmail } = await import('@/lib/email-templates/send-email');
      return await sendTemplateEmail('blog-activity', email, {
        templateData: { name: post.author_name, title: post.title, kind: data.kind, actor, comment, views: post.views, link: `https://mycampulse.app/stories/${post.id}` },
        idempotencyKey: key,
      });
    } catch (error) {
      console.error('[email] blog activity send failed', error);
      return { sent: false, reason: 'send_failed' };
    }
  });

// Emails the recipient of a direct message. Only the first unread message in a
// burst triggers an email, so a chat never floods someone's inbox.
export const notifyDirectMessage = createServerFn({ method: 'POST' })
  .middleware([optionalSupabaseAuth])
  .inputValidator(z.object({ messageId: z.string().uuid() }))
  .handler(async ({ context, data }): Promise<SoftResult> => {
    const userId = context.userId;
    if (!userId) return { sent: false, reason: 'unauthorized' };
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: msg } = await supabaseAdmin.from('direct_messages').select('id,sender_id,recipient_id,read').eq('id', data.messageId).maybeSingle();
      if (!msg || msg.sender_id !== userId || msg.read) return { sent: false, reason: 'not_found' };
      const { count } = await supabaseAdmin.from('direct_messages').select('id', { count: 'exact', head: true })
        .eq('sender_id', userId).eq('recipient_id', msg.recipient_id).eq('read', false);
      if ((count ?? 0) > 1) return { sent: false, reason: 'already_notified' };

      const [{ data: sender }, { data: recipient }] = await Promise.all([
        supabaseAdmin.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabaseAdmin.from('profiles').select('display_name').eq('id', msg.recipient_id).maybeSingle(),
      ]);
      const { data: author } = await supabaseAdmin.auth.admin.getUserById(msg.recipient_id);
      const email = author.user?.email;
      if (!email) return { sent: false, reason: 'no_email' };
      const s = sender as Record<string, unknown> | null;
      const { sendTemplateEmail } = await import('@/lib/email-templates/send-email');
      return await sendTemplateEmail('direct-message', email, {
        templateData: {
          name: recipient?.display_name,
          sender: (s?.['display_name'] as string) || 'A member',
          username: (s?.['username'] as string) || undefined,
          link: `https://mycampulse.app/messages?to=${userId}`,
        },
        idempotencyKey: `dm-${msg.id}`,
      });
    } catch (error) {
      console.error('[email] direct message send failed', error);
      return { sent: false, reason: 'send_failed' };
    }
  });
