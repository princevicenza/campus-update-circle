import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function Leaderboard({ course }: { course: string }) {
  const [rows, setRows] = useState<{ name: string; best: number; is_me: boolean }[] | null>(null);
  useEffect(() => { void supabase.rpc('practice_leaderboard', { _course: course }).then(({ data }) => setRows(data ?? [])); }, [course]);
  return <section className="mt-6 rounded-lg border bg-card p-4 text-left">
    <h2 className="text-lg">This week's top scores — {course}</h2>
    <p className="text-xs text-muted-foreground">Best score from tests of 10+ questions in the last 7 days. First names only.</p>
    {!rows ? <p className="mt-2 text-sm">Loading…</p> : rows.length === 0 ? <p className="mt-2 text-sm">No scores yet this week.</p> :
      <ol className="mt-2 grid gap-1 text-sm">{rows.map((r, i) => <li key={i} className={`flex justify-between rounded px-2 py-1 ${r.is_me ? 'bg-primary/10 font-semibold' : ''}`}><span>{i + 1}. {r.name}{r.is_me ? ' (you)' : ''}</span><span>{r.best}%</span></li>)}</ol>}
  </section>;
}
