import { useLocation, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Header back arrow; hidden on the home feed. Falls back to home when there is no history (e.g. opened from a shared link). */
export function BackButton() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  if (pathname === '/') return null;
  return (
    <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label="Go back" title="Go back"
      onClick={() => {
        const idx = (window.history.state as { idx?: number; __TSR_index?: number } | null);
        const hasPrev = (idx?.__TSR_index ?? idx?.idx ?? 0) > 0 || (document.referrer && new URL(document.referrer).origin === window.location.origin);
        if (hasPrev) window.history.back(); else void navigate({ to: '/' });
      }}>
      <ArrowLeft />
    </Button>
  );
}
