import { useEffect, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { useStudent } from '@/components/campus/AuthProvider';

export function RequireMarketAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useStudent();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !user) {
      void navigate({ to: '/market/join', replace: true });
    }
  }, [ready, user, navigate]);

  if (!ready || !user) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center">
        <Loader2 className="size-7 animate-spin text-secondary" />
        <p className="mt-3 text-sm font-semibold text-muted-foreground">
          {ready ? 'Redirecting to sign in…' : 'Checking your session…'}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
