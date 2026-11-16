import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CheckCircle2, Copy, Lock, MessageCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from '@/components/campus/AuthProvider';

const SITE = 'https://mycampulse.app';
export const storyUrl = (id: string) => `${SITE}/stories/${id}`;
export const whatsappText = (title: string, id: string) =>
  `📢 ${title}\n\nRead the requirements and apply on My Campulse: ${storyUrl(id)}`;
export const findEmail = (body: string) => body.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? '';

export function ShareOpportunity({ id, title }: { id: string; title: string }) {
  return (
    <div className="mt-6 flex flex-wrap gap-2">
      <Button asChild variant="outline" size="sm">
        <a href={`https://wa.me/?text=${encodeURIComponent(whatsappText(title, id))}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Share to WhatsApp</a>
      </Button>
      <Button variant="outline" size="sm" onClick={async () => { await navigator.clipboard.writeText(storyUrl(id)); toast.success('My Campulse link copied.'); }}>
        <Copy />Copy My Campulse link
      </Button>
    </div>
  );
}

const CHECKLIST = ['Updated CV (PDF)', 'Cover letter or personal statement', 'Certificates / transcripts', 'NYSC or ID document if requested', 'Read eligibility and deadline'];

export function OpportunityApply({ postId, title, href, body }: { postId: string; title: string; href: string; body: string }) {
  const { user } = useStudent();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ticks, setTicks] = useState<boolean[]>(CHECKLIST.map(() => false));
  const email = href ? '' : findEmail(body);
  const key = ['job_application', postId, user?.id];
  const { data: app } = useQuery({
    queryKey: key, enabled: !!user,
    queryFn: async () => (await supabase.from('job_applications').select('*').eq('post_id', postId).eq('user_id', user!.id).maybeSingle()).data,
  });
  const { data: profile } = useQuery({
    queryKey: ['profile-mini', user?.id], enabled: !!user && open,
    queryFn: async () => (await supabase.from('profiles').select('display_name,department,level').eq('id', user!.id).maybeSingle()).data,
  });

  if (!href && !email) return null;
  if (!user) return <Button asChild variant="outline" className="mt-6"><Link to="/auth"><Lock />Sign in to apply</Link></Button>;

  const track = async (status: 'saved' | 'applied'): Promise<unknown> => {
    const { error } = await supabase.from('job_applications').upsert({ user_id: user.id, post_id: postId, kind: 'external', status }, { onConflict: 'user_id,post_id' });
    if (error) return toast.error(error.message);
    toast.success(status === 'applied' ? 'Marked as applied — see it on your dashboard.' : 'Saved to your applications.');
    return qc.invalidateQueries({ queryKey: key });
  };

  const submitDirect = async (e: React.FormEvent<HTMLFormElement>): Promise<unknown> => {
    e.preventDefault(); setBusy(true);
    const f = new FormData(e.currentTarget); const cv = f.get('cv') as File | null;
    let cv_path = '';
    if (cv && cv.size) {
      if (cv.type !== 'application/pdf' || cv.size > 10 * 1024 * 1024) { setBusy(false); return toast.error('CV must be a PDF under 10 MB.'); }
      cv_path = `${user.id}/${postId}-${Date.now()}.pdf`;
      const up = await supabase.storage.from('applications').upload(cv_path, cv, { contentType: 'application/pdf' });
      if (up.error) { setBusy(false); return toast.error(up.error.message); }
    }
    const { error } = await supabase.from('job_applications').upsert({
      user_id: user.id, post_id: postId, kind: 'direct', status: 'applied', cv_path,
      full_name: String(f.get('name')), email: String(f.get('email')), phone: String(f.get('phone')), note: String(f.get('note') || ''),
    }, { onConflict: 'user_id,post_id' });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success('Application submitted on My Campulse.'); setOpen(false);
    return qc.invalidateQueries({ queryKey: key });
  };

  return (
    <div className="mt-6">
      {app?.status === 'applied'
        ? <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary"><CheckCircle2 className="size-4" />You applied {app.kind === 'direct' ? 'on My Campulse' : '(tracked)'}</p>
        : null}
      <Button onClick={() => setOpen(true)}>{email ? <><Send />Quick apply on My Campulse</> : <>Apply <ArrowUpRight /></>}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{email ? 'Apply on My Campulse' : 'Before you apply'}</DialogTitle>
            <DialogDescription>{title}</DialogDescription>
          </DialogHeader>
          {email ? (
            <form className="space-y-3" onSubmit={submitDirect}>
              <input name="name" required maxLength={120} className="field" placeholder="Full name" defaultValue={profile?.display_name ?? ''} key={profile?.display_name} aria-label="Full name" />
              <input name="email" type="email" required maxLength={200} className="field" placeholder="Email" defaultValue={user.email ?? ''} aria-label="Email" />
              <input name="phone" required maxLength={40} className="field" placeholder="Phone number" aria-label="Phone" />
              <textarea name="note" maxLength={2000} rows={3} className="field" placeholder="Short cover note (optional)" aria-label="Cover note" />
              <label className="block text-xs font-semibold">CV (PDF, max 10 MB)<input name="cv" type="file" accept="application/pdf" required className="mt-1 block w-full text-xs" /></label>
              <Button disabled={busy} className="w-full"><Send />{busy ? 'Submitting…' : 'Submit application'}</Button>
              <p className="text-[11px] text-muted-foreground">Recruiter contact listed: {email}. Your application is recorded on My Campulse and shared with the employer by the My Campulse team.</p>
            </form>
          ) : (
            <div className="space-y-4">
              <ul className="space-y-2">
                {CHECKLIST.map((c, i) => (
                  <li key={c}><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ticks[i]} onChange={() => setTicks(t => t.map((v, j) => j === i ? !v : v))} />{c}</label></li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <Button asChild onClick={() => void track('applied')}><a href={href} target="_blank" rel="noopener noreferrer">Continue to official application <ArrowUpRight /></a></Button>
                <Button variant="outline" onClick={() => void track('saved')}>Save for later</Button>
              </div>
              <p className="text-[11px] text-muted-foreground">The official page opens in a new tab — My Campulse stays open here. We'll mark it as applied on your dashboard.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function MyApplications() {
  const { user } = useStudent();
  const { data = [] } = useQuery({
    queryKey: ['my-applications', user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from('job_applications').select('id,status,kind,created_at,post_id,posts(title)').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(20)).data ?? [],
  });
  if (!user || !data.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl">My applications</h2>
      <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
        {data.map((a: any) => (
          <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <Link to="/stories/$id" params={{ id: a.post_id }} className="font-semibold hover:text-primary">{a.posts?.title ?? 'Opportunity'}</Link>
            <span className="text-xs text-muted-foreground">{a.status === 'applied' ? (a.kind === 'direct' ? 'Applied on My Campulse' : 'Applied') : 'Saved'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
