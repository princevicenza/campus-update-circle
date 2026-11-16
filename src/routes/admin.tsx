import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, ClipboardList, KeyRound, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { PageIntro, SignInPrompt } from '@/components/campus/Forms';
import { useStudent } from '@/components/campus/AuthProvider';
import { RoleReviewList } from '@/components/campus/RoleApplications';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { canApproveRoles, dateLabel, roleLabel } from '@/lib/campus/data';

export const Route = createFileRoute('/admin')({
  head: () => pageHead('Admin dashboard', 'Approve verified roles and manage publishing permissions on My Campulse.'),
  component: Admin,
});

const tabs = ['Pending', 'Verified members', 'Publishing', 'History'] as const;

function Admin() {
  const { user, ready } = useStudent();
  const [tab, setTab] = useState<(typeof tabs)[number]>('Pending');
  const { data: access, isLoading } = useQuery({
    queryKey: ['admin-access', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('user_roles').select('role').eq('user_id', user!.id);
      return canApproveRoles((data ?? []).map((r) => r.role));
    },
  });
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    enabled: !!access,
    queryFn: async () => {
      const [pending, members, posts] = await Promise.all([
        supabase.from('role_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.rpc('admin_members'),
        supabase.from('posts').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);
      return { pending: pending.count ?? 0, members: (members.data ?? []).length, posts: posts.count ?? 0 };
    },
  });

  return (
    <Shell>
      <div className="campus-container">
        <PageIntro eyebrow="ADMINISTRATION" title="Admin dashboard." description="Confirm student authorities, manage verified members, and decide who can publish." />
        {!ready || (user && isLoading) ? <p className="text-sm">Loading…</p>
          : !user ? <SignInPrompt text="open the admin dashboard" />
          : !access ? <p className="text-sm text-muted-foreground">Only My Campulse administrators can open this page.</p>
          : <>
            <div className="mb-8 grid gap-3 sm:grid-cols-3">
              <Stat icon={<ClipboardList className="size-4" />} label="Pending applications" value={stats?.pending} />
              <Stat icon={<Users className="size-4" />} label="Verified roles" value={stats?.members} />
              <Stat icon={<BadgeCheck className="size-4" />} label="Stories awaiting review" value={stats?.posts} link />
            </div>
            <div className="mb-6 flex gap-2 overflow-auto">
              {tabs.map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} onClick={() => setTab(t)}>{t}</Button>)}
            </div>
            {tab === 'Pending' ? <RoleReviewList /> : tab === 'Verified members' ? <Members /> : tab === 'Publishing' ? <Publishing /> : <History />}
          </>}
      </div>
    </Shell>
  );
}

function Stat({ icon, label, value, link }: { icon: React.ReactNode; label: string; value: number | undefined; link?: boolean }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</p>
      <p className="mt-2 text-3xl font-bold">{value ?? '–'}</p>
      {link && <Link to="/editor" className="mt-1 inline-block text-xs font-semibold text-primary">Open editorial desk →</Link>}
    </div>
  );
}

function Members() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('');
  const { data = [], isLoading } = useQuery({
    queryKey: ['admin-members'],
    queryFn: async () => { const { data, error } = await supabase.rpc('admin_members'); if (error) throw error; return data ?? []; },
  });
  const list = data.filter((m) => `${m.display_name} ${m.role} ${m.area} ${m.faculty} ${m.department}`.toLowerCase().includes(filter.toLowerCase()));
  if (isLoading) return <p className="text-sm">Loading…</p>;
  return (
    <>
      <input className="field mb-4" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search members, roles, faculties…" aria-label="Search verified members" />
      {!list.length && <p className="text-sm text-muted-foreground">No verified members found.</p>}
      {list.map((m) => (
        <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4">
          <div>
            <p className="text-sm font-semibold">{m.display_name || 'Student'} <span className="ml-1 rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">{roleLabel(m.role)}</span></p>
            <p className="mt-1 text-xs text-muted-foreground">{[m.area, m.faculty, m.department, m.level].filter(Boolean).join(' · ') || 'No details yet'}</p>
          </div>
          {m.role !== 'admin' && (
            <Button variant="outline" size="sm" onClick={async () => {
              if (!window.confirm(`Remove ${roleLabel(m.role)} role from ${m.display_name || 'this student'}?`)) return;
              const { error } = await supabase.rpc('admin_revoke_role', { role_row: m.id });
              if (error) toast.error(error.message); else { toast.success('Role removed.'); void qc.invalidateQueries(); }
            }}>Remove role</Button>
          )}
        </div>
      ))}
    </>
  );
}

function Publishing() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ['role-permissions-admin'],
    queryFn: async () => { const { data, error } = await supabase.from('role_permissions').select('*').order('role'); if (error) throw error; return data ?? []; },
  });
  if (isLoading) return <p className="text-sm">Loading…</p>;
  return (
    <div className="max-w-xl">
      <p className="mb-4 flex items-start gap-2 text-sm text-muted-foreground"><KeyRound className="mt-0.5 size-4 shrink-0 text-primary" />Roles switched on here can open the editorial desk and publish or reject student submissions. Administrators can always publish.</p>
      {data.map((p) => (
        <label key={p.role} className="flex cursor-pointer items-center justify-between gap-3 border-b border-border py-4">
          <span><span className="block text-sm font-semibold">{roleLabel(p.role)}</span><span className="text-xs text-muted-foreground">{p.can_publish ? 'Can publish submissions' : 'Cannot publish'}</span></span>
          <input type="checkbox" className="size-5 accent-primary" checked={p.can_publish} onChange={async (e) => {
            const { error } = await supabase.rpc('set_role_publish', { target_role: p.role, allowed: e.target.checked });
            if (error) toast.error(error.message); else { toast.success('Publishing permission updated.'); void qc.invalidateQueries(); }
          }} />
        </label>
      ))}
    </div>
  );
}

function History() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['admin-history'],
    queryFn: async () => { const { data, error } = await supabase.rpc('admin_reviewed_applications'); if (error) throw error; return data ?? []; },
  });
  if (isLoading) return <p className="text-sm">Loading…</p>;
  if (!data.length) return <p className="text-sm text-muted-foreground">No reviewed applications yet.</p>;
  return <>{data.map((a) => (
    <div key={a.id} className="flex items-center justify-between gap-3 border-b border-border py-3 text-sm">
      <span>{a.display_name || 'Student'} — {a.position_title} <span className="text-muted-foreground">({roleLabel(a.role)})</span></span>
      <span className={`text-xs font-semibold capitalize ${a.status === 'approved' ? 'text-primary' : 'text-muted-foreground'}`}>{a.status}{a.reviewed_at ? ` · ${dateLabel(a.reviewed_at)}` : ''}</span>
    </div>
  ))}</>;
}
