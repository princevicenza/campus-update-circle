import { useEffect, useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { toast } from 'sonner';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';

export const MARKET_REDIRECT_KEY = 'campulse-market-redirect';

export const Route = createFileRoute('/market/join')({
  head: () =>
    pageHead(
      'Sign in — Campulse Market',
      'Sign in or create an account inside Campulse Market to buy, sell, or run errands on OAU campus.',
    ),
  component: MarketJoinPage,
});

type Intent = 'buy' | 'sell' | 'runner';

const SELL_ZONES = [
  {
    id: 'buka',
    emoji: '🍲',
    title: 'New Buka',
    subtitle: 'Block A, Big Bar, Block B, Block C, or Car Wash — pick your exact room.',
    target: '/market/buka',
  },
  {
    id: 'new-market',
    emoji: '🛍️',
    title: 'New Market',
    subtitle: 'Provisions, gadgets, fashion, tailoring & general campus retail.',
    target: '/market/vendor?zone=new-market',
  },
  {
    id: 'outposts',
    emoji: '📍',
    title: 'Outposts (Hostel, SUB & Faculties)',
    subtitle: 'Fajuyi, Moremi, Awo, Mozambique, SUB, or faculty kiosks.',
    target: '/market/vendor?zone=outposts',
  },
  {
    id: 'flea',
    emoji: '🎒',
    title: 'Student Flea Market',
    subtitle: 'Sell pre-loved textbooks, calculators, fans, or student services.',
    target: '/market/flea',
  },
  {
    id: 'other',
    emoji: '✨',
    title: 'Anywhere else on campus',
    subtitle: 'Register a custom campus location on Shop Desk.',
    target: '/market/vendor',
  },
] as const;

function MarketJoinPage() {
  const { user } = useStudent();
  const navigate = useNavigate();

  const [intent, setIntent] = useState<Intent>('buy');
  const [sellZoneId, setSellZoneId] = useState<string>('buka');

  // In-market auth state
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');

  const targetUrl =
    intent === 'buy'
      ? '/market'
      : intent === 'runner'
        ? '/market/runner'
        : (SELL_ZONES.find((z) => z.id === sellZoneId)?.target ?? '/market/vendor');

  function goToTarget(url: string) {
    if (url.includes('?')) {
      const [path, qs] = url.split('?');
      const params = new URLSearchParams(qs);
      const zone = params.get('zone') ?? undefined;
      void navigate({
        to: path as '/market/vendor',
        search: zone ? { zone } : undefined,
        replace: true,
      });
    } else {
      void navigate({ to: url as '/market', replace: true });
    }
  }

  // If returning from Google OAuth inside Market, forward to saved Market destination
  useEffect(() => {
    if (!user) return;
    try {
      const saved = localStorage.getItem(MARKET_REDIRECT_KEY);
      if (saved && saved.startsWith('/market')) {
        localStorage.removeItem(MARKET_REDIRECT_KEY);
        goToTarget(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  async function handleGoogleAuth() {
    setAuthError('');
    setAuthMessage('');
    setBusy(true);
    try {
      try {
        localStorage.setItem(MARKET_REDIRECT_KEY, targetUrl);
      } catch {
        // ignore storage errors
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/market/join`,
        },
      });
      if (error) {
        setAuthError(error.message || 'Could not start Google sign-in.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setAuthError('Enter a valid email and a password of at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (authMode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setAuthError(error.message || 'Invalid email or password.');
          return;
        }
        toast.success('Signed in to Campulse Market!');
        goToTarget(targetUrl);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              display_name: displayName.trim() || trimmedEmail.split('@')[0],
              market_role: intent,
              market_zone: intent === 'sell' ? sellZoneId : undefined,
            },
            emailRedirectTo: `${window.location.origin}/market/join`,
          },
        });
        if (error) {
          setAuthError(error.message || 'Could not create account.');
          return;
        }
        if (data.session) {
          toast.success('Welcome to Campulse Market!');
          goToTarget(targetUrl);
        } else {
          try {
            localStorage.setItem(MARKET_REDIRECT_KEY, targetUrl);
          } catch {
            // ignore
          }
          setAuthMessage(
            'Check your email inbox to confirm your account, then sign in right here.',
          );
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-secondary">
          Campulse Market · OAU Ile-Ife
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
          {user ? 'Where would you like to go?' : 'Sign in to Campulse Market'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Buy, sell, or run errands across campus — without leaving Campulse Market.
        </p>
      </div>

      {/* Step 1: Buy, Sell, or Run Errands */}
      <div className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setIntent('buy')}
          className={`flex flex-col items-start rounded-2xl border p-5 text-left transition ${
            intent === 'buy'
              ? 'border-secondary bg-secondary/10 shadow-xs'
              : 'border-border bg-card hover:border-secondary/50'
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShoppingBag className="size-5" />
            </span>
            {intent === 'buy' && <CheckCircle2 className="size-5 text-secondary" />}
          </div>
          <h2 className="mt-3 text-base font-extrabold">I want to Buy</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Browse New Buka, New Market, hostel kiosks, and Flea Market with escrow protection.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setIntent('sell')}
          className={`flex flex-col items-start rounded-2xl border p-5 text-left transition ${
            intent === 'sell'
              ? 'border-secondary bg-secondary/10 shadow-xs'
              : 'border-border bg-card hover:border-secondary/50'
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <Store className="size-5" />
            </span>
            {intent === 'sell' && <CheckCircle2 className="size-5 text-secondary" />}
          </div>
          <h2 className="mt-3 text-base font-extrabold">I want to Sell</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Claim your New Buka room, register a New Market or hostel shop, or post in Flea Market.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setIntent('runner')}
          className={`flex flex-col items-start rounded-2xl border p-5 text-left transition ${
            intent === 'runner'
              ? 'border-secondary bg-secondary/10 shadow-xs'
              : 'border-border bg-card hover:border-secondary/50'
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Bike className="size-5" />
            </span>
            {intent === 'runner' && <CheckCircle2 className="size-5 text-secondary" />}
          </div>
          <h2 className="mt-3 text-base font-extrabold">Run Errands</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Deliver food and items from New Buka &amp; New Market to hostels and earn delivery fees.
          </p>
        </button>
      </div>

      {/* Step 2: Shop Location (only when Selling) */}
      {intent === 'sell' && (
        <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <div>
            <h2 className="text-base font-extrabold">Where is your shop located?</h2>
            <p className="text-xs text-muted-foreground">
              Select your campus zone so your shop is organized in the right directory.
            </p>
          </div>

          <div className="space-y-2">
            {SELL_ZONES.map((z) => {
              const selected = sellZoneId === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSellZoneId(z.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? 'border-secondary bg-secondary/10'
                      : 'border-border bg-background hover:border-secondary/40'
                  }`}
                >
                  <span className="text-xl">{z.emoji}</span>
                  <div className="flex-1">
                    <p className="text-sm font-bold">{z.title}</p>
                    <p className="text-xs text-muted-foreground">{z.subtitle}</p>
                  </div>
                  {selected && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-secondary" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Step 3: Either Continue (if signed in) OR In-Market Sign In / Sign Up */}
      {user ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-xs">
            <span className="font-semibold">
              Signed in as <strong>{user.email}</strong>
            </span>
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                toast.success('Signed out. You can now sign in with another account.');
              }}
              className="inline-flex items-center gap-1 font-bold text-secondary hover:underline"
            >
              <LogOut className="size-3.5" />
              Sign out / Switch account
            </button>
          </div>

          <button
            type="button"
            onClick={() => goToTarget(targetUrl)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-3.5 text-sm font-bold text-secondary-foreground shadow-xs transition hover:opacity-90"
          >
            <span>
              {intent === 'buy'
                ? 'Continue to Marketplace'
                : intent === 'runner'
                  ? 'Continue to Runner Desk'
                  : 'Continue to Shop Setup'}
            </span>
            <ArrowRight className="size-4" />
          </button>
        </div>
      ) : (
        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">
              {authMode === 'signin' ? 'Welcome back' : 'Create your Market account'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                setAuthError('');
                setAuthMessage('');
              }}
              className="text-xs font-bold text-secondary hover:underline"
            >
              {authMode === 'signin' ? 'New here? Create an account' : 'Have an account? Sign in'}
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleAuth()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background py-2.5 text-xs font-bold transition hover:bg-muted disabled:opacity-60"
          >
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>or with email</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={(e) => void handleEmailAuth(e)} className="space-y-3">
            {authMode === 'signup' && (
              <div className="space-y-1">
                <label className="text-xs font-bold">Your name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Tunde Adebayo"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            {authError && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                {authError}
              </p>
            )}

            {authMessage && (
              <p className="rounded-xl bg-secondary/15 px-3 py-2 text-xs font-semibold text-secondary">
                {authMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-3 text-xs font-bold text-secondary-foreground shadow-xs transition hover:opacity-90 disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              <span>
                {authMode === 'signin'
                  ? 'Sign in & Continue'
                  : 'Create Account & Continue'}
              </span>
              <ArrowRight className="size-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
