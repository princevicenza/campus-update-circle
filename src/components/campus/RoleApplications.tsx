import { useState } from 'react';
import { Mail } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { applicableRoles, roleLabel, dateLabel } from '@/lib/campus/data';

/** Student-facing: apply to be verified as an editor, class rep, PRO or other student authority. */
export function ApplyForRole({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState('class_rep');
  const { data: apps = [] } = useQuery({
    queryKey: ['role-applications', userId],
    queryFn: async () => {
      const { data, error } = await supabase.from('role_applications').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  return (
    <section className="mt-10 rounded-lg border border-border p-5">
      <h2 className="flex items-center gap-2 text-xl"><BadgeCheck className="size-5 text-primary" />Get verified as a student authority</h2>
      <p className="mt-2 text-sm text-muted-foreground">Lecturers, class reps, PROs, senate members, moderators and editors can apply. Only the site administrator approves applications. Once an administrator confirms your position, a verified badge appears next to your name on stories, comments and Lecture Room messages.</p>
      {apps.length > 0 && (
        <ul className="mt-4 space-y-2">
          {apps.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 rounded-md bg-secondary px-3 py-2 text-sm">
              <span>{a.position_title} <span className="text-muted-foreground">({roleLabel(a.role)}{a.area ? ` · ${a.area}` : ''})</span></span>
              <span className="text-xs font-semibold capitalize">{a.status === 'pending' ? 'Awaiting approval' : a.status}</span>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-5 grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          setBusy(true);
          const { error } = await supabase.from('role_applications').insert({
            user_id: userId,
            role: String(f.get('role')),
            position_title: String(f.get('position_title')).trim(),
            area: String(f.get('area') || '').trim(),
            evidence: String(f.get('evidence')).trim(),
            official_email: String(f.get('official_email') || '').trim().toLowerCase(),
          });
          setBusy(false);
          if (error) toast.error(error.message.includes('one_pending') ? 'You already have a pending application for this role.' : error.message.includes('official_email') ? 'Use your official university email ending in .edu.ng.' : error.message);
          else { form.reset(); toast.success('Application sent. An administrator will review it.'); void qc.invalidateQueries({ queryKey: ['role-applications'] }); }
        }}
      >
        <label className="text-xs font-semibold">Role
          <select name="role" className="field mt-2" required value={role} onChange={(e) => setRole(e.target.value)}>
            {applicableRoles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold">Official position title
          <input name="position_title" className="field mt-2" required minLength={2} maxLength={120} placeholder="e.g. Class rep, CSC 300L" />
        </label>
        {role === 'lecturer' && (
          <div className="sm:col-span-2 rounded-md border border-primary/40 bg-primary/5 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold"><Mail className="size-4 text-primary" />Official email required</p>
            <p className="mt-1 text-muted-foreground">Only lecturers with an official university email (for example name@oauife.edu.ng) will be verified. Applications with personal emails such as Gmail or Yahoo will not be approved. The administrator reviews every lecturer application personally.</p>
            <label className="mt-3 block text-xs font-semibold">Official university email
              <input name="official_email" type="email" className="field mt-2" required maxLength={200} pattern="[^@\s]+@[^@\s]+\.edu\.ng" title="Official email ending in .edu.ng" placeholder="name@oauife.edu.ng" />
            </label>
          </div>
        )}
        <label className="text-xs font-semibold sm:col-span-2">Who you represent (optional)
          <input name="area" className="field mt-2" maxLength={160} placeholder="e.g. Computer Science and Engineering, 300L" />
        </label>
        <label className="text-xs font-semibold sm:col-span-2">How can we confirm this?
          <textarea name="evidence" className="field mt-2" rows={3} required minLength={10} maxLength={2000} placeholder="Who appointed or elected you, and a contact (lecturer, HOD, union official) who can confirm." />
        </label>
        <div className="sm:col-span-2"><Button disabled={busy}>{busy ? 'Sending…' : 'Apply for verification'}</Button></div>
      </form>
    </section>
  );
}

/** Admin-facing: approve or reject pending role applications. */
export function RoleReviewList() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['role-review'],
    queryFn: async () => {
      const { data: apps, error } = await supabase.from('role_applications').select('*').eq('status', 'pending').order('created_at');
      if (error) throw error;
      const ids = (apps ?? []).map((a) => a.user_id);
      const { data: names } = ids.length ? await supabase.rpc('role_application_names', { user_ids: ids }) : { data: [] };
      const byId = Object.fromEntries((names ?? []).map((n) => [n.id, n]));
      const { data: emails } = ids.length ? await supabase.rpc('admin_applicant_emails', { user_ids: ids }) : { data: [] };
      const mailById = Object.fromEntries((emails ?? []).map((m) => [m.id, m]));
      return (apps ?? []).map((a) => ({ ...a, profile: byId[a.user_id], account: mailById[a.user_id] }));
    },
  });
  async function decide(id: string, approve: boolean) {
    const { error } = await supabase.rpc('review_role_application', { application: id, approve });
    if (error) toast.error(error.message);
    else { toast.success(approve ? 'Approved — badge is now live.' : 'Application rejected.'); void qc.invalidateQueries(); }
  }
  if (isLoading) return <p className="text-sm">Loading…</p>;
  if (!data?.length) return <p className="text-sm text-muted-foreground">No pending role applications.</p>;
  return (
    <>
      {data.map((a) => (
        <article key={a.id} className="border-b border-border py-5">
          <p className="text-xs text-primary">{roleLabel(a.role)} · {dateLabel(a.created_at)}</p>
          <h2 className="mt-2 text-lg">{a.profile?.display_name || 'Student'} — {a.position_title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{[a.profile?.faculty, a.profile?.department, a.profile?.level].filter(Boolean).join(' · ') || 'Profile not completed'}{a.area ? ` · Represents: ${a.area}` : ''}</p>
          {a.role === 'lecturer' && (
            <div className="mt-3 rounded-md border border-primary/40 bg-primary/5 p-3 text-sm">
              <p><strong>Official email given:</strong> {a.official_email || '—'}</p>
              <p><strong>Account email:</strong> {a.account?.email ?? 'unknown'} {a.account?.email_confirmed ? '(confirmed)' : '(not confirmed)'}</p>
              <p className="mt-1 text-xs text-muted-foreground">Only approve if the email is an official university address (.edu.ng) and you have confirmed this person is a lecturer.</p>
            </div>
          )}
          <p className="mt-3 whitespace-pre-wrap text-sm">{a.evidence}</p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => decide(a.id, true)}>Approve &amp; verify</Button>
            <Button variant="outline" onClick={() => decide(a.id, false)}>Reject</Button>
          </div>
        </article>
      ))}
    </>
  );
}
