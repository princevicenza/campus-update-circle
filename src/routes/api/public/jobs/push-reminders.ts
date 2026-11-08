import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { dueAlerts, reachesStudent, type TimetableEntry } from '@/lib/campus/timetable';

// Runs every 5 minutes: pushes 1-hour, 30-minute and "starting now" class alerts.
// Times are Lagos (UTC+1, no DST); shifting the clock lets the shared helpers use local getters on a UTC worker.
const LAGOS_OFFSET = 60 * 60_000;
const WINDOW = 5 * 60_000;

export const Route = createFileRoute('/api/public/jobs/push-reminders')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const { pushToUsers } = await import('@/lib/campus/push.server');

        const now = new Date(Date.now() + LAGOS_OFFSET + (new Date().getTimezoneOffset() * 60_000));
        const prev = new Date(now.getTime() - WINDOW);
        const { data: entries } = await supabaseAdmin.from('timetable_entries').select('*').eq('day_of_week', now.getDay());
        const alerts = dueAlerts((entries ?? []) as TimetableEntry[], prev, now);
        if (!alerts.length) return Response.json({ alerts: 0 });

        const { data: subs } = await supabaseAdmin.from('push_subscriptions').select('user_id');
        const subIds = [...new Set((subs ?? []).map((s) => s.user_id))];
        const { data: profs } = subIds.length ? await supabaseAdmin.from('profiles').select('id,department,level,account_type').in('id', subIds) : { data: [] };
        let sent = 0;
        for (const a of alerts) {
          const { error: dup } = await supabaseAdmin.from('push_sent').insert({ key: a.key });
          if (dup) continue; // already sent
          const e = a.entry;
          let users: string[] = [e.owner_id];
          if (e.scope === 'class') users.push(...(profs ?? []).filter((p) => p.account_type !== 'lecturer' && reachesStudent(e, p)).map((p) => p.id));
          if (e.scope === 'room' && e.room_id) {
            const { data: m } = await supabaseAdmin.from('room_members').select('user_id').eq('room_id', e.room_id).eq('status', 'active');
            users.push(...(m ?? []).map((x) => x.user_id));
          }
          const { data: hidden } = await supabaseAdmin.from('timetable_hidden').select('user_id').eq('entry_id', e.id);
          const hid = new Set((hidden ?? []).map((h) => h.user_id));
          users = users.filter((u) => subIds.includes(u) && !hid.has(u));
          const when = a.kind === 'hour' ? 'in 1 hour' : a.kind === 'soon' ? 'in 30 mins' : 'is starting now';
          sent += await pushToUsers(supabaseAdmin, users, {
            title: `${e.course_code} ${when}`,
            body: [e.title, e.mode === 'online' ? 'Online' : e.venue].filter(Boolean).join(' · '),
            url: '/timetable', tag: a.key,
          });
        }
        await supabaseAdmin.from('push_sent').delete().lt('created_at', new Date(Date.now() - 2 * 86400_000).toISOString());
        return Response.json({ alerts: alerts.length, sent });
      },
    },
  },
});
