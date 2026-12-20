import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { portalPath } from '@/lib/campus/portal';
import { profileComplete } from '@/lib/campus/profile-setup';
import { useStudent } from '@/components/campus/AuthProvider';

export const Route = createFileRoute('/auth')({
  head: () => pageHead('Join the community', 'Sign in or create your My Campulse account.'),
  component: Auth,
});

type RoleChoice = 'student' | 'graduate' | 'jambite' | 'aspirant' | 'lecturer';

const ROLES: Array<{ id: RoleChoice; label: string; portalLabel: string }> = [
  { id: 'student', label: 'Undergraduate Student', portalLabel: 'Student Portal' },
  { id: 'graduate', label: 'Graduate / Alumni', portalLabel: 'Graduate Portal' },
  { id: 'jambite', label: 'Jambite (UTME)', portalLabel: 'JAMB Portal' },
  { id: 'aspirant', label: 'Aspirant (Post-UTME / DE)', portalLabel: 'JAMB & Aspirant Portal' },
  { id: 'lecturer', label: 'Lecturer', portalLabel: 'Lecturer Portal' },
];

function Auth() {
  const { user } = useStudent();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [role, setRole] = useState<RoleChoice>('student');
  const [pickedRole, setPickedRole] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    void (async () => {
      const marketRedirect =
        typeof window !== 'undefined' ? localStorage.getItem('campulse-market-redirect') : null;
      if (typeof window !== 'undefined' && marketRedirect) {
        localStorage.removeItem('campulse-market-redirect');
      }
      const explicitRole =
        typeof window !== 'undefined' ? (localStorage.getItem('campulse-login-redirect') as RoleChoice | null) : null;
      if (typeof window !== 'undefined' && explicitRole) {
        localStorage.removeItem('campulse-login-redirect');
      }
      const { data } = await supabase
        .from('profiles')
        .select('display_name,faculty,department,level,account_type')
        .eq('id', user.id)
        .maybeSingle();
      if (!active) return;
      if (profileComplete(data)) {
        if (marketRedirect && marketRedirect.startsWith('/market')) {
          window.location.assign(marketRedirect);
          return;
        }
        if (explicitRole) {
          const target =
            explicitRole === 'lecturer'
              ? '/lecturer-portal'
              : explicitRole === 'graduate'
                ? '/graduate-portal'
                : explicitRole === 'jambite' || explicitRole === 'aspirant'
                  ? '/jamb'
                  : '/portal';
          void navigate({ to: target, replace: true });
          return;
        }
        void navigate({ to: portalPath(data!.level, data!.account_type), replace: true });
      } else {
        void navigate({ to: '/welcome', replace: true });
      }
    })();
    return () => {
      active = false;
    };
  }, [user, navigate]);

  const friendlyAuthError = (msg: string) =>
    /failed to fetch/i.test(msg) ? 'Cannot reach the configured authentication server. Please try again later.' : msg;

  async function social(provider: 'google') {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('campulse-signup-role', role);
        if (pickedRole) localStorage.setItem('campulse-login-redirect', role);
      }
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
      if (!supabaseUrl || !supabaseKey) {
        setError('Google sign-in is unavailable because authentication is not configured.');
        return;
      }
      try {
        const res = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey } });
        if (!res.ok) throw new Error('Auth unavailable');
      } catch {
        setError('Cannot reach the authentication server right now. Please try again later.');
        return;
      }
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin + '/auth', queryParams: { prompt: 'select_account' } },
      });
      if (oauthErr) setError(friendlyAuthError(oauthErr.message));
    } catch (e) {
      setError(e instanceof Error ? friendlyAuthError(e.message) : 'Google sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const googleLogo = (
    <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );

  const activeRole = ROLES.find((r) => r.id === role)!;

  return (
    <Shell>
      <div className="campus-container max-w-md py-12">
        {mode !== 'forgot' && (
          <div role="tablist" className="mb-6 grid grid-cols-2 rounded-md border border-border bg-secondary p-1 text-sm font-semibold">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError('');
                setMessage('');
              }}
              className={`rounded px-3 py-2 ${mode === 'signin' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError('');
                setMessage('');
              }}
              className={`rounded px-3 py-2 ${mode === 'signup' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}
            >
              Create account
            </button>
          </div>
        )}

        <p className="text-xs font-bold uppercase text-primary">YOUR PEOPLE. YOUR SIGNAL.</p>
        <h1 className="mt-3 text-3xl">
          {mode === 'signup' ? 'Find your place.' : mode === 'forgot' ? 'Back to your signal.' : 'Welcome back.'}
        </h1>
        <p className="mb-6 mt-3 text-sm text-muted-foreground">
          {mode === 'forgot'
            ? 'We’ll email you a link to reset your password.'
            : `Choose your portal role below (${activeRole.portalLabel}).`}
        </p>

        {mode !== 'forgot' && (
          <fieldset className="mb-5 rounded-md border border-border p-3">
            <legend className="px-1 text-xs font-bold">I am signing in / registering as</legend>
            <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
              {ROLES.map((r) => (
                <label key={r.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="role_choice"
                    checked={role === r.id}
                    onChange={() => {
                      setRole(r.id);
                      setPickedRole(true);
                    }}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
            {role === 'lecturer' && (
              <p className="mt-2 text-[10px] text-muted-foreground">
                Lecturers are verified by the administrator using an official university email.
              </p>
            )}
          </fieldset>
        )}

        {mode !== 'forgot' && (
          <div className="mb-6 space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => social('google')}
              className="flex h-10 w-full items-center justify-center gap-[10px] rounded-md border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium leading-5 text-[#1F1F1F] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {googleLogo}
              <span>{busy ? 'Opening Google…' : `Continue with Google (${activeRole.label})`}</span>
            </button>
            <div className="flex items-center gap-3 py-2 text-[10px] text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              OR WITH EMAIL
              <span className="h-px flex-1 bg-border" />
            </div>
          </div>
        )}

        {message && (
          <p role="status" className="mb-5 rounded-md bg-secondary p-4 text-sm">
            {message}
          </p>
        )}
        {error === 'popup' ? (
          <div role="alert" className="mb-5 rounded-md border border-destructive/40 p-4 text-sm">
            <p className="font-semibold text-destructive">Your browser blocked the Google sign-in window.</p>
            <p className="mt-2 text-muted-foreground">Allow pop-ups for this site and try again, or open My Campulse in its own tab.</p>
            <a
              href={typeof window !== 'undefined' ? window.location.href : '/auth'}
              target="_blank"
              rel="noopener"
              className="mt-3 inline-block font-semibold text-primary underline"
            >
              Open in a new tab
            </a>
          </div>
        ) : (
          error && (
            <p role="alert" className="mb-5 text-sm text-destructive">
              {error}
            </p>
          )
        )}

        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            setMessage('');
            const f = new FormData(e.currentTarget);
            const email = String(f.get('email'));
            const password = String(f.get('password') || '');
            if (typeof window !== 'undefined') {
        localStorage.setItem('campulse-signup-role', role);
        if (pickedRole) localStorage.setItem('campulse-login-redirect', role);
      }

            if (mode === 'forgot') {
              const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + '/reset-password',
              });
              if (error) setError(friendlyAuthError(error.message));
              else setMessage('Check your email for a password-reset link.');
            } else if (mode === 'signup') {
              const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                  emailRedirectTo: window.location.origin + '/auth',
                  data: {
                    display_name: String(f.get('display_name')),
                    account_type: role === 'lecturer' ? 'lecturer' : 'student',
                    intended_role: role,
                  },
                },
              });
              if (error) setError(friendlyAuthError(error.message));
              else if (!data.session) setMessage('Check your email to confirm your account before signing in.');
            } else {
              const { error } = await supabase.auth.signInWithPassword({ email, password });
              if (error) setError(friendlyAuthError(error.message));
            }
            setBusy(false);
          }}
        >
          {mode === 'signup' && (
            <label className="block text-xs font-semibold">
              Display name
              <input
                name="display_name"
                className="field mt-2"
                required
                maxLength={80}
                placeholder={role === 'lecturer' ? 'e.g. Dr. A. Adeleke' : 'e.g. Tunde Balogun'}
              />
            </label>
          )}
          <label className="block text-xs font-semibold">
            Email address
            <input name="email" type="email" className="field mt-2" required autoComplete="email" />
          </label>
          {mode !== 'forgot' && (
            <label className="block text-xs font-semibold">
              Password
              <input
                name="password"
                type="password"
                className="field mt-2"
                required
                minLength={8}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </label>
          )}
          {mode === 'signup' && (
            <p className="text-xs text-muted-foreground">
              By creating an account, you agree to the community guidelines and privacy policy.
            </p>
          )}
          <Button className="w-full" disabled={busy}>
            {busy
              ? 'Please wait…'
              : mode === 'signup'
                ? `Create ${activeRole.label} account`
                : mode === 'forgot'
                  ? 'Send reset link'
                  : `Sign in to ${activeRole.portalLabel}`}
            {mode === 'forgot' ? <Mail /> : <ArrowRight />}
          </Button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setMode(mode === 'signup' ? 'signin' : 'signup');
              setError('');
              setMessage('');
            }}
          >
            {mode === 'signup' ? 'Already a member? Sign in' : 'New here? Create account'}
          </Button>
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setMode(mode === 'forgot' ? 'signin' : 'forgot');
              setMessage('');
              setError('');
            }}
          >
            {mode === 'forgot' ? 'Back to sign in' : 'Forgot password?'}
          </Button>
        </div>
      </div>
    </Shell>
  );
}
