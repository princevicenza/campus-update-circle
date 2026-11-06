import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';

// Scheduled summary emails (daily / weekly) for students who switched them on
// in their profile. Sent through Brevo, from hello@mycampulse.app.
// Sender hello@mycampulse.app must be verified in the Brevo dashboard.

const SITE = 'https://mycampulse.app';
// Brevo's free plan allows 300 emails/day. Stay under it: each digest run
// caps recipients and sends in batched API calls (up to 500 per call).
const MAX_RECIPIENTS = 280;
const BATCH_SIZE = 500;

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
}

function section(title: string, rows: string[]) {
  if (!rows.length) return '';
  return `<h3 style="margin:20px 0 8px;font-size:14px;color:#1a2233;">${title}</h3><ul style="margin:0;padding-left:18px;font-size:13px;color:#333;">${rows.map((r) => `<li style="margin-bottom:6px;">${r}</li>`).join('')}</ul>`;
}

export const Route = createFileRoute('/api/public/jobs/digest')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const body = (await request.json().catch(() => ({}))) as { kind?: string };
        const kind = body.kind === 'weekly' ? 'weekly' : 'daily';
        const since = new Date(Date.now() - (kind === 'weekly' ? 7 : 1) * 24 * 60 * 60 * 1000).toISOString();

        const LOVABLE_API_KEY = process.env['LOVABLE_API_KEY'];
        const BREVO_API_KEY = process.env['BREVO_API_KEY'];
        if (!LOVABLE_API_KEY || !BREVO_API_KEY) {
          return Response.json({ error: 'mail not configured' }, { status: 500 });
        }
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        const { data: profiles } = await supabaseAdmin
          .from('profiles')
          .select('id,display_name,faculty,department,level')
          .eq(kind === 'weekly' ? 'digest_weekly' : 'digest_daily', true)
          .limit(MAX_RECIPIENTS);

        let skipped = 0;
        const day = new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' });
        const subject = kind === 'weekly' ? `Your week on campus — ${day}` : `Your campus day in one minute — ${day}`;
        const queue: { email: string; html: string }[] = [];

        for (const p of profiles ?? []) {
          const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(p.id);
          const email = authUser.user?.email;
          if (!email) { skipped++; continue; }

          // Fresh stories in the student's area (or campus-wide) during the window.
          const match = [p.faculty, p.department, p.level].filter(Boolean).join(',');
          const { data: posts } = await supabaseAdmin
            .from('posts').select('id,title,category')
            .eq('status', 'published').gte('created_at', since)
            .or(`faculty.is.null,faculty.eq.,faculty.in.(${JSON.stringify(match)})`)
            .order('created_at', { ascending: false }).limit(10);

          const { data: myPosts } = await supabaseAdmin
            .from('posts').select('id,title,views')
            .eq('author_id', p.id).eq('status', 'published').limit(10);
          const myIds = (myPosts ?? []).map((x) => x.id);
          const [likes, comments, followers] = myIds.length
            ? await Promise.all([
                supabaseAdmin.from('post_likes').select('id', { count: 'exact', head: true }).in('post_id', myIds).gte('created_at', since),
                supabaseAdmin.from('comments').select('id', { count: 'exact', head: true }).in('post_id', myIds).gte('created_at', since),
                supabaseAdmin.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', p.id).gte('created_at', since),
              ])
            : [{ count: 0 }, { count: 0 }, { count: 0 }];

          const storyRows = (posts ?? []).map(
            (x) => `<a href="${SITE}/stories/${x.id}" style="color:#e4573d;text-decoration:none;">${esc(x.title)}</a> <span style="color:#888;">· ${esc(x.category)}</span>`
          );
          const activity = [
            (likes.count ?? 0) > 0 ? `<b>${likes.count}</b> new like${likes.count === 1 ? '' : 's'} on your posts` : '',
            (comments.count ?? 0) > 0 ? `<b>${comments.count}</b> new comment${comments.count === 1 ? '' : 's'} on your posts` : '',
            (followers.count ?? 0) > 0 ? `<b>${followers.count}</b> new follower${followers.count === 1 ? '' : 's'}` : '',
          ].filter(Boolean);

          if (!storyRows.length && !activity.length) { skipped++; continue; }

          const html = `<div style="max-width:560px;margin:0 auto;font-family:Arial,sans-serif;background:#ffffff;">
  <div style="padding:20px 24px;border-bottom:3px solid #e4573d;">
    <span style="font-size:22px;font-weight:800;color:#1a2233;">cam<span style="color:#e4573d;">pulse.</span></span>
    <span style="display:block;font-size:10px;letter-spacing:1px;color:#888;text-transform:uppercase;margin-top:2px;">The Student Signal · ${kind === 'weekly' ? 'Weekly' : 'Daily'} summary</span>
  </div>
  <div style="padding:20px 24px;">
    <p style="font-size:14px;color:#333;">Hi ${esc(p.display_name)},</p>
    <p style="font-size:13px;color:#555;">Here is your ${kind === 'weekly' ? 'week' : 'day'} on campus — ${esc(day)}.</p>
    ${section('Your activity', activity)}
    ${section(kind === 'weekly' ? 'This week on campus' : 'Today on campus', storyRows)}
    <p style="margin-top:24px;"><a href="${SITE}/portal" style="display:inline-block;background:#e4573d;color:#ffffff;padding:10px 18px;border-radius:6px;font-size:13px;font-weight:bold;text-decoration:none;">Open your student portal</a></p>
    <p style="margin-top:24px;font-size:11px;color:#999;">You asked for ${kind} summaries in your Campulse profile. Turn them off anytime on your <a href="${SITE}/account" style="color:#e4573d;">profile page</a>. {{ unsubscribe }}</p>
  </div>
</div>`;

          queue.push({ email, html });
        }

        // Send in batched Brevo calls: one API request per BATCH_SIZE students,
        // each with its own personalized content.
        let sent = 0, failed = 0;
        for (let i = 0; i < queue.length; i += BATCH_SIZE) {
          const chunk = queue.slice(i, i + BATCH_SIZE);
          const res = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'api-key': BREVO_API_KEY },
            body: JSON.stringify({
              sender: { name: 'Campulse', email: 'hello@mycampulse.app' },
              subject,
              htmlContent: chunk[0]?.html ?? '',
              messageVersions: chunk.map((c) => ({ to: [{ email: c.email }], subject, htmlContent: c.html })),
            }),
          });
          if (res.ok) sent += chunk.length;
          else { failed += chunk.length; console.error('[digest] batch send failed', res.status, await res.text()); }
        }

        return Response.json({ kind, recipients: (profiles ?? []).length, sent, skipped, failed, capped: (profiles ?? []).length >= MAX_RECIPIENTS });
      },
    },
  },
});
