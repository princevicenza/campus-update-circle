import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ONBOARDING_KEY } from '@/lib/campus/updates-feed';

type State = { welcomed?: boolean; dismissed?: boolean; timetable?: boolean; members?: boolean };
const read = (): State => { try { return JSON.parse(localStorage.getItem(ONBOARDING_KEY) || '{}'); } catch { return {}; } };
const write = (s: State) => localStorage.setItem(ONBOARDING_KEY, JSON.stringify(s));
export function markOnboarding(k: keyof State) { if (typeof window !== 'undefined') write({ ...read(), [k]: true }); }

const slides = [
  { t: 'Your signal', d: 'Read verified campus news, events and opportunities picked for your faculty and level. The bell at the top tells you when something new is published.' },
  { t: 'Your schedule & rooms', d: 'Add your timetable and get bell reminders 1 hour, 30 minutes and when class starts. Join lecture rooms and alumni circles.' },
  { t: 'Your community', d: 'Pick an @username, follow coursemates in Members, and send private messages.' },
];

export function Onboarding({ profile }: { profile: { username?: string | null; faculty?: string; level?: string } | null }) {
  const [s, setS] = useState<State | null>(null);
  const [step, setStep] = useState(0);
  useEffect(() => setS(read()), []);
  if (!s) return null;
  const update = (n: State) => { write(n); setS(n); };
  const tasks = [
    { done: !!profile?.username, label: 'Choose your @username', hint: 'Makes your profile easy to share', to: '/account' as const },
    { done: !!profile?.faculty && !!profile?.level, label: 'Set your faculty, department & level', hint: 'Filters your news and class reminders', to: '/account' as const },
    { done: !!s.timetable, label: 'Check your class timetable', hint: 'Turn on bell reminders', to: '/timetable' as const, k: 'timetable' as const },
    { done: !!s.members, label: 'Explore the Members directory', hint: 'Find coursemates and follow them', to: '/members' as const, k: 'members' as const },
  ];
  const doneCount = tasks.filter(t => t.done).length;
  const last = step === slides.length - 1;
  return <>
    <Dialog open={!s.welcomed} onOpenChange={o => { if (!o) update({ ...s, welcomed: true }); }}>
      <DialogContent className="max-w-md">
        <p className="text-xs font-bold uppercase text-primary">Welcome to My Campulse · {step + 1} of {slides.length}</p>
        <DialogTitle className="text-2xl">{slides[step]?.t}</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed">{slides[step]?.d}</DialogDescription>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex gap-1.5">{slides.map((_, i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i === step ? 'bg-primary' : 'bg-secondary'}`} />)}</div>
          <div className="flex gap-2">
            {step > 0 && <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>}
            <Button onClick={() => last ? update({ ...s, welcomed: true }) : setStep(step + 1)}>{last ? 'Go to my portal' : 'Next'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    {!s.dismissed && doneCount < tasks.length && <section className="mb-8 rounded-lg border border-border bg-secondary/50 p-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-xs font-bold uppercase text-primary">Getting started · {doneCount} of {tasks.length} done</p><h2 className="mt-1 text-xl">Make My Campulse yours</h2></div>
        <Button variant="ghost" size="icon" aria-label="Hide getting started" onClick={() => update({ ...s, dismissed: true })}><X /></Button>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-background"><div className="h-full rounded-full bg-primary" style={{ width: `${(doneCount / tasks.length) * 100}%` }} /></div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">{tasks.map(t => <li key={t.label}>
        <Link to={t.to} onClick={() => t.k && markOnboarding(t.k)} className="flex items-start gap-3 rounded-md bg-background p-3 hover:ring-1 hover:ring-primary">
          {t.done ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" /> : <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />}
          <span><span className={`block text-sm font-semibold ${t.done ? 'line-through opacity-60' : ''}`}>{t.label}</span><span className="text-xs text-muted-foreground">{t.hint}</span></span>
        </Link></li>)}</ul>
    </section>}
  </>;
}
