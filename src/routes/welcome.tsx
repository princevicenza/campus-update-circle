import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { SignInPrompt } from '@/components/campus/Forms';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { directory, faculties, levels } from '@/lib/campus/data';
import { portalPath } from '@/lib/campus/portal';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/welcome')({
  head: () => pageHead('Welcome to My Campulse', 'Set up your faculty, department and level so your timetable and class alerts work.'),
  component: Welcome,
});

type RoleChoice = 'student' | 'graduate' | 'jambite' | 'aspirant' | 'lecturer';

function roleFromProfile(acct: string, lvl: string): RoleChoice {
  if (acct === 'lecturer') return 'lecturer';
  if (lvl === 'Graduate') return 'graduate';
  if (lvl === 'Jambite') return 'jambite';
  if (lvl === 'Aspirant') return 'aspirant';
  return 'student';
}

function Welcome() {
  const { user, ready } = useStudent();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [role, setRole] = useState<RoleChoice>('student');
  const [faculty, setFaculty] = useState('');
  const [department, setDepartment] = useState('');
  const [level, setLevel] = useState('');
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ['welcome-profile', user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from('profiles').select('display_name,faculty,department,level,account_type').eq('id', user!.id).maybeSingle()).data,
  });
  useEffect(() => {
    if (!user) return;
    const meta = user.user_metadata || {};
    const storedRole = (typeof window !== 'undefined' ? localStorage.getItem('campulse-signup-role') : null) as RoleChoice | null;
    const metaRole = (meta['intended_role'] as RoleChoice | undefined) || storedRole;
    if (!data) {
      setName(meta['full_name'] || meta['name'] || '');
      if (metaRole) setRole(metaRole);
      return;
    }
    const fromProfile = data.display_name && data.display_name.toLowerCase() !== 'student' ? data.display_name : '';
    setName(fromProfile || meta['full_name'] || meta['name'] || '');
    const resolved = data.level || data.account_type === 'lecturer' ? roleFromProfile(data.account_type || 'student', data.level || '') : (metaRole || roleFromProfile(data.account_type || 'student', data.level || ''));
    setRole(resolved);
    setFaculty(data.faculty || '');
    setDepartment(data.department || '');
    setLevel(data.level || '');
  }, [data, user]);

  const lecturer = role === 'lecturer';
  const effectiveLevel =
    role === 'lecturer'
      ? ''
      : role === 'graduate'
        ? 'Graduate'
        : role === 'jambite'
          ? 'Jambite'
          : role === 'aspirant'
            ? 'Aspirant'
            : level;
  const ok = name.trim().length > 1 && faculty && department && (lecturer || effectiveLevel);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !ok) return;
    setBusy(true);
    const payload = {
      display_name: name.trim().slice(0, 80),
      account_type: lecturer ? 'lecturer' : 'student',
      faculty,
      department,
      level: effectiveLevel,
    };
    const { error } = await supabase.from('profiles').upsert({ id: user.id, ...payload }, { onConflict: 'id' });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (typeof window !== 'undefined') localStorage.removeItem('campulse-signup-role');
    await qc.invalidateQueries();
    toast.success('You are all set.');
    void navigate({ to: portalPath(effectiveLevel, payload.account_type), replace: true });
  }

  const undergradLevels = levels.filter((l) => l !== 'Graduate');

  return <Shell><div className="campus-container max-w-lg py-12">
    {!ready ? <p className="text-sm">Loading…</p> : !user ? <SignInPrompt text="finish setting up your account" /> : <>
      <p className="text-xs font-bold uppercase text-primary">Step 2 of 2</p>
      <h1 className="mt-3 text-3xl">Welcome to My Campulse! Let's set up your campus hub.</h1>
      <p className="mb-7 mt-3 text-sm text-muted-foreground">We use this to open your dedicated portal, lectures, and exam tools. All fields are required.</p>
      <form className="space-y-4" onSubmit={save}>
        <fieldset className="rounded-md border border-border p-3"><legend className="px-1 text-xs font-bold">I am a</legend><div className="grid grid-cols-2 gap-2 text-sm">
          {([
            ['student', 'Undergraduate Student'],
            ['graduate', 'Graduate / Alumni'],
            ['jambite', 'Jambite (UTME)'],
            ['aspirant', 'Aspirant (Post-UTME / DE)'],
            ['lecturer', 'Lecturer'],
          ] as [RoleChoice, string][]).map(([id, label]) => (
            <label key={id} className="flex items-center gap-2">
              <input type="radio" checked={role === id} onChange={() => setRole(id)} />
              {label}
            </label>
          ))}
        </div></fieldset>
        <label className="block text-xs font-semibold">{lecturer ? 'Name and title' : 'Your name'}<input className="field mt-2" required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder={lecturer ? 'e.g. Dr. A. Adeleke' : 'e.g. Tunde Balogun'} /></label>
        <label className="block text-xs font-semibold">{role === 'jambite' || role === 'aspirant' ? 'Target Faculty' : 'Faculty'}<select className="field mt-2" required value={faculty} onChange={e => { setFaculty(e.target.value); setDepartment(''); }}><option value="">Select faculty</option>{faculties.map(f => <option key={f}>{f}</option>)}</select></label>
        <label className="block text-xs font-semibold">{role === 'jambite' || role === 'aspirant' ? 'Target Department' : 'Department'}<select className="field mt-2" required value={department} onChange={e => setDepartment(e.target.value)} disabled={!faculty}><option value="">{faculty ? 'Select department' : 'Pick a faculty first'}</option>{(directory[faculty] || []).map(d => <option key={d}>{d}</option>)}</select></label>
        {role === 'student' && <label className="block text-xs font-semibold">Level<select className="field mt-2" required value={level} onChange={e => setLevel(e.target.value)}><option value="">Select level</option>{undergradLevels.map(l => <option key={l}>{l}</option>)}</select></label>}
        <Button className="w-full" disabled={busy || !ok}>{busy ? 'Saving…' : 'Save & open my portal'}<ArrowRight /></Button>
      </form>
    </>}
  </div></Shell>;
}
