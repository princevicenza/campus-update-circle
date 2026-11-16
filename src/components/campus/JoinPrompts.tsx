import { useEffect, useState } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, CalendarClock, MessageCircle, Radio, X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudent } from './AuthProvider';
import { getCommunityTotals } from '@/lib/campus/community.functions';

const perks = [
  { Icon: Radio, text: 'Join live classes and get your attendance recorded' },
  { Icon: CalendarClock, text: 'Your timetable with class reminders' },
  { Icon: MessageCircle, text: 'Lecture rooms, study groups and messages' },
];

/** Remembers a dismissal on this browser; read only after hydration. */
function useDismissed(key: string) {
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => { try { setDismissed(localStorage.getItem(key) === '1'); } catch { setDismissed(false); } }, [key]);
  return [dismissed, () => { setDismissed(true); try { localStorage.setItem(key, '1'); } catch { /* ignore */ } }] as const;
}

function useMemberCount() {
  const { data } = useQuery({ queryKey: ['community-totals'], queryFn: () => getCommunityTotals(), staleTime: 30_000 });
  return data?.registered_subscribers;
}

/** Homepage welcome card for visitors; dismissible. */
export function WelcomeCard() {
  const { user, ready } = useStudent();
  const [dismissed, dismiss] = useDismissed('campulse-welcome-dismissed');
  if (!ready || user || dismissed) return null;
  return <section className="relative mt-6 rounded-lg border border-primary/30 bg-signal-soft p-5 sm:p-6">
    <button type="button" onClick={dismiss} aria-label="Dismiss welcome" className="absolute right-3 top-3 rounded p-1 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
    <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-primary"><Sparkles className="size-3.5" />New here?</p>
    <h2 className="mt-2 pr-8 text-2xl">Welcome to My Campulse — your OAU student hub.</h2>
    <p className="mt-2 text-sm text-muted-foreground">Reading is open to everyone. A free account unlocks the rest:</p>
    <ul className="mt-4 grid gap-2 sm:grid-cols-3">{perks.map(({ Icon, text }) => <li key={text} className="flex items-start gap-2 text-sm"><Icon className="mt-0.5 size-4 shrink-0 text-primary" />{text}</li>)}</ul>
    <div className="mt-5 flex flex-wrap gap-2"><Button asChild><Link to="/auth">Create free account <ArrowUpRight /></Link></Button><Button variant="ghost" onClick={dismiss}>Continue browsing</Button></div>
  </section>;
}

/** Floating reminder after a visitor scrolls a little; dismissible. */
export function JoinNudgeBar() {
  const { user, ready } = useStudent();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [dismissed, dismiss] = useDismissed('campulse-nudge-dismissed');
  const [scrolled, setScrolled] = useState(false);
  const members = useMemberCount();
  useEffect(() => { const on = () => { if (window.scrollY > 600) setScrolled(true); }; window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on); }, []);
  if (!ready || user || dismissed || !scrolled || path.startsWith('/auth')) return null;
  return <div role="region" aria-label="Join My Campulse" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-lg border border-border bg-background p-3 shadow-lg">
    <p className="min-w-0 flex-1 text-xs sm:text-sm">{members ? <>Join <strong>{members.toLocaleString('en-GB')}</strong> OAU members</> : 'Join OAU students'} for live classes, reminders and opportunities.</p>
    <Button asChild size="sm"><Link to="/auth">Register</Link></Button>
    <button type="button" onClick={dismiss} aria-label="Dismiss" className="rounded p-1 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
  </div>;
}

/** Benefit-led invite shown where a feature needs an account. */
export function FeatureInvite({ text }: { text: string }) {
  return <div className="rounded-lg border border-primary/30 bg-signal-soft p-5">
    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Free for OAU students</p>
    <h2 className="mt-2 text-xl">Create a free account to {text}.</h2>
    <ul className="mt-3 space-y-2">{perks.map(({ Icon, text: t }) => <li key={t} className="flex items-start gap-2 text-sm"><Icon className="mt-0.5 size-4 shrink-0 text-primary" />{t}</li>)}</ul>
    <div className="mt-4 flex flex-wrap items-center gap-3"><Button asChild><Link to="/auth">Create free account <ArrowUpRight /></Link></Button><Link to="/auth" className="text-sm underline">I already have an account</Link></div>
  </div>;
}
