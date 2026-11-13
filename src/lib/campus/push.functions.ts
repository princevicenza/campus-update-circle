import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { normCode, reachesStudent } from './timetable';

/** Push a lecturer's freshly published notice to the students it reaches. */
export const pushLecturerNotice = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { data: n } = await context.supabase.from('lecturer_notices').select('*').eq('id', data.id).maybeSingle();
    if (!n || n.author_id !== context.userId) throw new Error('Not your notice');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { pushToUsers } = await import('./push.server');
    const { data: subs } = await supabaseAdmin.from('push_subscriptions').select('user_id');
    const subIds = [...new Set((subs ?? []).map((s) => s.user_id))];
    if (!subIds.length) return { sent: 0 };
    const { data: profs } = await supabaseAdmin.from('profiles').select('id,department,level,account_type').in('id', subIds);
    const targets = new Set((profs ?? []).filter((p) => p.account_type !== 'lecturer' && reachesStudent(n, p)).map((p) => p.id));
    if (n.course_code) {
      const { data: tt } = await supabaseAdmin.from('timetable_entries').select('owner_id,course_code,scope').eq('scope', 'personal');
      for (const t of tt ?? []) if (normCode(t.course_code) === normCode(n.course_code) && subIds.includes(t.owner_id)) targets.add(t.owner_id);
    }
    targets.delete(context.userId);
    const sent = await pushToUsers(supabaseAdmin, [...targets], {
      title: `${n.course_code ? n.course_code + ' · ' : ''}${n.author_name || 'Lecturer'}`,
      body: n.title, url: '/portal', tag: `notice-${n.id}`,
    });
    return { sent };
  });

/** Lets a signed-in user send themselves a test alert. */
export const pushTest = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { pushToUsers } = await import('./push.server');
    const sent = await pushToUsers(supabaseAdmin, [context.userId], { title: 'Campus Pulse', body: 'Alerts are on. You will get class reminders here.', url: '/timetable', tag: 'test' });
    return { sent };
  });

/** Alert subscribed students the moment a lecturer starts a live class. */
export const pushLiveClassStarted = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { data: s } = await context.supabase.from('live_sessions').select('*').eq('id', data.id).maybeSingle();
    if (!s || s.lecturer_id !== context.userId) throw new Error('Not your class');
    if (s.status !== 'live') return { sent: 0 };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { pushToUsers } = await import('./push.server');
    const { error: dup } = await supabaseAdmin.from('push_sent').insert({ key: `live-${s.id}` });
    if (dup) return { sent: 0 };
    const { data: subs } = await supabaseAdmin.from('push_subscriptions').select('user_id');
    const subIds = [...new Set((subs ?? []).map((x) => x.user_id))];
    if (!subIds.length) return { sent: 0 };
    const { data: profs } = await supabaseAdmin.from('profiles').select('id,department,level,account_type').in('id', subIds);
    const targets = new Set((profs ?? []).filter((p) => p.account_type !== 'lecturer' && reachesStudent(s, p)).map((p) => p.id));
    if (s.course_code) {
      const { data: tt } = await supabaseAdmin.from('timetable_entries').select('owner_id,course_code').eq('scope', 'personal');
      for (const t of tt ?? []) if (normCode(t.course_code) === normCode(s.course_code) && subIds.includes(t.owner_id)) targets.add(t.owner_id);
    }
    targets.delete(context.userId);
    const sent = await pushToUsers(supabaseAdmin, [...targets], {
      title: `${s.course_code} is LIVE now`, body: `Your lecturer started: ${s.title}. Tap to join.`, url: `/live/${s.id}`, tag: `live-${s.id}`,
    });
    return { sent };
  });
