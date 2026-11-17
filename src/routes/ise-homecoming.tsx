import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { CalendarDays, MapPin, ArrowUpRight, Users, Download } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import iseVideo from '@/assets/videos/oau-ise4-homecoming.mp4.asset.json';
import { toast } from 'sonner';

const EVENT = 'ise4-2026';
const FORM = 'https://bit.ly/OAU-ISE-4';

export const Route = createFileRoute('/ise-homecoming')({
  head: () => pageHead('ISE 4.0 & OAU Alumni Global Homecoming 2026', 'Join staff, students and alumni at OAU, Ile-Ife from 25–27 November 2026 for capacity building, mentorship, networking and alumni celebration.'),
  component: IsePage,
});

type Row = { full_name: string; created_at: string };

function IsePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [list, setList] = useState<Row[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id ?? null;
      setUserId(uid);
      if (!uid) return;
      const [{ data: prof }, { data: mine }, { data: isAdmin }] = await Promise.all([
        supabase.from('profiles').select('display_name').eq('id', uid).maybeSingle(),
        supabase.from('event_registrations').select('full_name').eq('event_key', EVENT).eq('user_id', uid).maybeSingle(),
        supabase.rpc('is_admin'),
      ]);
      setName(mine?.full_name ?? prof?.display_name ?? '');
      setDone(!!mine);
      if (isAdmin) {
        setAdmin(true);
        const { data: rows } = await supabase.from('event_registrations').select('full_name, created_at').eq('event_key', EVENT).order('created_at');
        setList(rows ?? []);
      }
    })();
  }, []);

  async function register() {
    if (!userId) return;
    const clean = name.trim();
    if (clean.length < 2) { toast.error('Please type your full name.'); return; }
    const win = window.open('', '_blank');
    setBusy(true);
    const { error } = await supabase.from('event_registrations').upsert({ event_key: EVENT, user_id: userId, full_name: clean }, { onConflict: 'event_key,user_id' });
    setBusy(false);
    if (error) { win?.close(); toast.error('Could not save your name. Please try again.'); return; }
    setDone(true);
    if (admin) setList(l => l.some(r => r.full_name === clean) ? l : [...l, { full_name: clean, created_at: new Date().toISOString() }]);
    if (win) win.location.href = FORM; else window.location.href = FORM;
  }

  function downloadCsv() {
    const csv = 'Name,Registered at\n' + list.map(r => `"${r.full_name.replace(/"/g, '""')}",${new Date(r.created_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'ise4-campulse-registrations.csv';
    a.click();
  }

  return (
    <Shell>
      <div className="campus-container max-w-3xl py-8">
        <p className="text-[10px] font-bold uppercase text-primary">Event · Students, graduates, staff & alumni</p>
        <h1 className="mt-2 break-words text-3xl sm:text-4xl">ISE 4.0 & OAU Alumni Global Homecoming 2026</h1>
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1"><CalendarDays className="size-4" />25–27 November 2026</span>
          <span className="inline-flex items-center gap-1"><MapPin className="size-4" />Obafemi Awolowo University, Ile-Ife</span>
        </div>
        <video src={iseVideo.url} controls playsInline preload="metadata" className="mt-6 max-h-[70vh] w-full rounded-lg bg-muted object-contain" aria-label="ISE 4.0 homecoming video" />
        <p className="mt-6 leading-relaxed">Join us for three days of exciting activities, capacity building, mentorship, networking and alumni celebration. Staff, students and alumni can all take part — register below. Don't miss out!</p>

        <section className="mt-8 rounded-lg border border-border bg-secondary/40 p-5">
          <h2 className="text-lg">Register to attend</h2>
          {userId === null ? (
            <div className="mt-3 space-y-3 text-sm">
              <p className="text-muted-foreground">Sign in so we can add your name to the Campulse attendee list, or go straight to the official form.</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild><Link to="/auth">Sign in to register</Link></Button>
                <Button asChild variant="outline"><a href={FORM} target="_blank" rel="noopener">Official form <ArrowUpRight /></a></Button>
              </div>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <label className="block text-sm font-medium" htmlFor="ise-name">Your full name</label>
              <input id="ise-name" className="field" value={name} onChange={e => setName(e.target.value)} maxLength={120} />
              <Button onClick={register} disabled={busy}>{done ? 'Open the registration form again' : 'Register now'} <ArrowUpRight /></Button>
              {done && <p className="text-xs text-muted-foreground">Your name is on the list. Finish the official form that opened to complete registration.</p>}
            </div>
          )}
        </section>

        {admin && (
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg"><Users className="size-5" />Registered through Campulse ({list.length})</h2>
              <Button variant="outline" size="sm" onClick={downloadCsv} disabled={!list.length}><Download />Download list</Button>
            </div>
            <ol className="mt-3 list-decimal space-y-1 pl-6 text-sm">{list.map((r, i) => <li key={i}>{r.full_name}</li>)}</ol>
          </section>
        )}
      </div>
    </Shell>
  );
}
