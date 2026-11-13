import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Radio, CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { formatLiveSessionDate } from '@/lib/campus/live-sessions';

/** Live-now and upcoming (next 24h) classes the signed-in student can see; RLS decides the audience. */
export function LiveClassBanner({ userId }: { userId: string }) {
  const { data = [] } = useQuery({
    queryKey: ['live-class-banner', userId],
    refetchInterval: 30_000,
    queryFn: async () => {
      const until = new Date(Date.now() + 24 * 3600_000).toISOString();
      const { data, error } = await supabase.from('live_sessions')
        .select('id,course_code,title,status,scheduled_at,lecturer_id')
        .or(`status.eq.live,and(status.eq.scheduled,scheduled_at.lte.${until})`)
        .neq('lecturer_id', userId)
        .order('scheduled_at').limit(6);
      if (error) throw error;
      return data ?? [];
    },
  });
  if (!data.length) return null;
  const live = data.filter((s) => s.status === 'live');
  const soon = data.filter((s) => s.status === 'scheduled');
  return <section className="mb-6 grid gap-3" aria-label="Live classes">
    {live.map((s) => <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-destructive/60 bg-destructive/5 p-4">
      <div><p className="flex items-center gap-2 text-xs font-bold uppercase text-destructive"><span className="size-2 animate-pulse rounded-full bg-destructive" />Live now</p>
        <p className="mt-1 text-lg font-semibold">{s.course_code} · {s.title}</p></div>
      <Button asChild><Link to="/live/$id" params={{ id: s.id }}><Radio className="size-4" />Join live class</Link></Button>
    </div>)}
    {soon.length > 0 && <div className="rounded-lg border border-border p-4"><p className="flex items-center gap-2 text-sm font-semibold"><CalendarClock className="size-4 text-primary" />Upcoming live classes</p>
      <ul className="mt-2 grid gap-2">{soon.map((s) => <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span><b>{s.course_code}</b> · {s.title} — {formatLiveSessionDate(s.scheduled_at)}</span><Link className="text-primary underline" to="/live/$id" params={{ id: s.id }}>Open</Link></li>)}</ul></div>}
  </section>;
}
