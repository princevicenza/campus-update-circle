import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { Eye, UsersRound } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getCommunityTotals } from '@/lib/campus/community.functions';
import { VISIT_SESSION_KEY, visitSession } from '@/lib/campus/visit-session';

export function VisitRecorder() {
  const path = useRouterState({ select: state => state.location.pathname });
  const qc = useQueryClient();
  useEffect(() => {
    if (!['mycampulse.app', 'www.mycampulse.app', 'campus-update-circle.lovable.app'].includes(window.location.hostname)) return;
    let disposed = false;
    let recordedId = '';
    async function record() {
      if (document.visibilityState !== 'visible' || disposed) return;
      let session;
      try {
        session = visitSession(localStorage.getItem(VISIT_SESSION_KEY), Date.now(), () => crypto.randomUUID());
        localStorage.setItem(VISIT_SESSION_KEY, JSON.stringify(session));
      } catch { return; }
      if (session.id === recordedId) return;
      const { error } = await supabase.rpc('record_site_visit', { visit_id: session.id });
      if (!error && !disposed) {
        recordedId = session.id;
        void qc.invalidateQueries({ queryKey: ['community-totals'] });
      }
    }
    void record();
    const timer = window.setInterval(() => { void record(); }, 60_000);
    const onVisible = () => { void record(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { disposed = true; window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [path, qc]);
  return null;
}

export function CommunityActivity() {
  const { data, isError } = useQuery({ queryKey: ['community-totals'], queryFn: () => getCommunityTotals(), staleTime: 30_000, refetchInterval: 60_000 });
  return <section aria-label="My Campulse community totals" className="border-b border-border bg-muted/40">
    <div className="campus-container flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <span className="flex items-center gap-2 text-xs font-bold uppercase text-primary"><span className="signal-dot" />Our growing community</span>
      <dl className="flex flex-wrap items-center gap-x-8 gap-y-3">
        {[{ label: 'Total visits', value: data?.total_visits, Icon: Eye }, { label: 'Registered subscribers', value: data?.registered_subscribers, Icon: UsersRound }].map(({ label, value, Icon }) => <div key={label} className="flex items-center gap-2.5"><Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" /><div><dd className="text-xl font-bold tabular-nums leading-tight">{value === undefined ? '—' : value.toLocaleString('en-GB')}</dd><dt className="text-xs text-muted-foreground">{label}</dt></div></div>)}
      </dl>
      <p className="text-[10px] text-muted-foreground">{isError ? 'Counts temporarily unavailable' : 'Visits counted since 6 Nov 2026'}</p>
    </div>
  </section>;
}