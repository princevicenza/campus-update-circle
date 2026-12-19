import { useState, useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Store, Tag } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { PageIntro } from '@/components/campus/Forms';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const WAITLIST_KEY = 'campulse_market_waitlist_v1';
const ROLES = [
  { id: 'buyer', label: 'Buyer — looking for campus deals' },
  { id: 'seller', label: 'Seller — I run a student business or sell items' },
  { id: 'both', label: 'Both buying and selling' },
] as const;

type RoleId = (typeof ROLES)[number]['id'];

export function MarketWaitlist() {
  const { user } = useStudent();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<RoleId>('both');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [joinedEmail, setJoinedEmail] = useState('');

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
  }, [user?.email, email]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(WAITLIST_KEY);
      if (saved) setJoinedEmail(saved);
    } catch {
      // ignore storage access errors
    }
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;
    setBusy(true);
    const roleLabel = ROLES.find((r) => r.id === role)?.label ?? role;
    const details = note.trim()
      ? `Role: ${roleLabel}\nInterest: ${note.trim()}`
      : `Role: ${roleLabel}\nRequested early access to Campulse Market.`;

    const { error } = await supabase.from('requests').insert({
      kind: 'Contact',
      subject: 'Campulse Market waitlist',
      email: trimmed,
      body: details,
      user_id: user?.id ?? null,
    });

    setBusy(false);

    if (error) {
      const code = String(error.code ?? '');
      const text = `${error.message ?? ''} ${error.details ?? ''}`;
      const isUnmigratedOrOffline =
        ['PGRST205', '42P01'].includes(code) ||
        /fetch failed|Could not find the table|ENOTFOUND/i.test(text);
      if (!isUnmigratedOrOffline) {
        toast.error(error.message || 'Could not save your spot right now. Please try again.');
        return;
      }
    }

    try {
      localStorage.setItem(WAITLIST_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
    setJoinedEmail(trimmed);
    toast.success("You're on the Campulse Market waitlist.");
  }

  return (
    <Shell>
      <div className="campus-container max-w-4xl">
        <PageIntro
          eyebrow="CAMPULSE MARKET · EARLY ACCESS"
          title="The OAU campus marketplace is opening soon."
          description="Buy, sell, and discover trusted student vendors across Obafemi Awolowo University — textbooks, gadgets, fashion, food, and services in one verified place."
        />

        <div className="mb-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Verified student community',
              text: 'Built around My Campulse student accounts so you know who you are dealing with on campus.',
            },
            {
              icon: Tag,
              title: 'Zero listing hassle',
              text: 'Post textbooks, room essentials, tech, or student-run services in under a minute.',
            },
            {
              icon: Sparkles,
              title: 'Founding vendor perks',
              text: 'Waitlist sellers get priority onboarding and featured placement at launch.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-lg border border-border bg-card p-5">
              <span className="inline-flex size-9 items-center justify-center rounded-md bg-signal-soft text-primary">
                <item.icon className="size-4" />
              </span>
              <h2 className="mt-4 text-base font-semibold">{item.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>

        <section className="rounded-xl border border-border bg-secondary/40 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Store className="size-4" />
            <span>Join the waitlist</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold">Get notified first when Market opens.</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Leave your email and tell us whether you plan to buy, sell, or both. We’ll send you an invite as soon as doors open.
          </p>

          {joinedEmail ? (
            <div
              role="status"
              className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-background p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                <div>
                  <p className="text-sm font-semibold">You’re on the Campulse Market waitlist!</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    We’ve saved <span className="font-medium text-foreground">{joinedEmail}</span> for early-access launch updates.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  try {
                    localStorage.removeItem(WAITLIST_KEY);
                  } catch {
                    // ignore
                  }
                  setJoinedEmail('');
                }}
              >
                Use another email
              </Button>
            </div>
          ) : (
            <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
              <label className="block text-xs font-semibold">
                Email address
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@student.oauife.edu.ng"
                  autoComplete="email"
                  className="field mt-2"
                />
              </label>

              <label className="block text-xs font-semibold">
                How will you use Market?
                <select
                  className="field mt-2"
                  value={role}
                  onChange={(e) => setRole(e.target.value as RoleId)}
                >
                  {ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold sm:col-span-2">
                What do you want to buy or sell? (optional)
                <input
                  type="text"
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Engineering textbooks, laptops, thrifted wears, homemade meals…"
                  className="field mt-2"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 sm:col-span-2">
                <p className="text-[11px] text-muted-foreground">
                  No spam. Only a launch invite from the My Campulse team.
                </p>
                <Button type="submit" disabled={busy}>
                  {busy ? 'Joining waitlist…' : 'Join the waitlist'}
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </form>
          )}
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <span>Want to promote a student business before Market launches?</span>
          <Link to="/advertise" className="font-semibold text-primary underline">
            Advertise on My Campulse →
          </Link>
        </div>
      </div>
    </Shell>
  );
}
