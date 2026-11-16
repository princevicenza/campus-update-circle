import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { UserRound } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { PageIntro } from '@/components/campus/Forms';
import { AvatarImage } from '@/components/campus/AvatarImage';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { levels } from '@/lib/campus/data';

export const Route = createFileRoute('/members')({
  head: () => pageHead('Members', 'Find OAU students and graduates on My Campulse by name, @username, faculty, department or level.'),
  component: Members,
});

function Members() {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');
  const { data = [], isLoading } = useQuery({
    queryKey: ['members-dir', q, level],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('member_directory', { search: q.trim(), only_level: level });
      if (error) throw error;
      return data ?? [];
    },
  });
  return (
    <Shell>
      <div className="campus-container max-w-4xl">
        <PageIntro eyebrow="COMMUNITY" title="Find your people." description="Students and graduates who chose to be listed. Follow them or send a message." />
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <input className="field w-full sm:flex-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, @username, faculty, department…" aria-label="Search members" />
          <select className="field sm:w-48" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level"><option value="">All levels</option>{levels.map((l) => <option key={l}>{l}</option>)}</select>
        </div>
        <div className="mb-6 flex gap-2">
          <Button size="sm" variant={level === '' ? 'default' : 'outline'} onClick={() => setLevel('')}>Everyone</Button>
          <Button size="sm" variant={level === 'Graduate' ? 'default' : 'outline'} onClick={() => setLevel('Graduate')}>Graduates & alumni</Button>
        </div>
        {isLoading ? <p className="text-sm">Loading members…</p> : data.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.map((m) => (
              <li key={m.id}>
                <Link to="/students/$id" params={{ id: m.id }} className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-primary">
                  {m.avatar_url ? <AvatarImage path={m.avatar_url} className="size-12 rounded-full object-cover" /> : <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary"><UserRound className="size-5 text-muted-foreground" /></span>}
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{m.display_name}</span>
                    {m.username && <span className="block text-xs text-muted-foreground">@{m.username}</span>}
                    <span className="block truncate text-[11px] text-muted-foreground">{[m.department || m.faculty, m.level].filter(Boolean).join(' · ')}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No members match that search.</p>}
      </div>
    </Shell>
  );
}
