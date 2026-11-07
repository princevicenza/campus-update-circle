import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Briefcase, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dateLabel } from '@/lib/campus/data';
import { forGraduates } from '@/lib/campus/portal';
import type { campusQuery } from '@/lib/campus/queries';

type Campus = Awaited<ReturnType<typeof campusQuery.queryFn & (() => Promise<unknown>)>>;
type Update = { id: string; title: string; body: string; faculty: string; department: string; level: string; category: string; created_at: string; sponsored: boolean; source: string };
const tabs = ['All', 'Opportunities', 'Resources', 'Events', 'Updates'] as const;

export function GraduateUpdates({ posts, profile }: { posts: Update[]; profile: { faculty: string; department: string; level: string } }) {
  const [tab, setTab] = useState<typeof tabs[number]>('All');
  const relevant = forGraduates(posts, profile);
  const updates = relevant.filter(p => tab === 'All' || (tab === 'Updates' ? !['Opportunities', 'Resources', 'Events'].includes(p.category) : p.category === tab));
  return <section className="mb-8 border-y border-border py-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-2xl"><GraduationCap className="size-6 text-primary" />Life after school</h2><Button asChild variant="outline" size="sm"><Link to="/submit"><Briefcase />Share an opportunity</Link></Button></div>
    <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Graduate updates">{tabs.map(t => <Button key={t} role="tab" aria-selected={tab === t} variant={tab === t ? 'default' : 'outline'} size="sm" onClick={() => setTab(t)}>{t}</Button>)}</div>
    {updates.length ? <div className="grid gap-4 sm:grid-cols-2">{updates.map(p => <article key={p.id} className="rounded-lg border border-border p-5"><p className="text-xs font-semibold text-primary">{p.sponsored ? 'Sponsored · ' : ''}{p.category}</p><h3 className="mt-2 text-lg"><Link to="/stories/$id" params={{ id: p.id }} className="hover:text-primary">{p.title}</Link></h3><p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.body}</p><p className="mt-4 text-xs text-muted-foreground">Source: {p.source} · {dateLabel(p.created_at)}</p></article>)}</div> : <p className="py-8 text-sm text-muted-foreground">No published {tab === 'All' ? 'graduate updates' : tab.toLowerCase()} for you yet.</p>}
  </section>;
}