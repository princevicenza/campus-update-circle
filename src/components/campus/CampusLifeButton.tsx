import { Link, useNavigate } from '@tanstack/react-router';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function useOpenCampusLife() {
  const navigate = useNavigate();
  async function open() {
    await navigate({ to: '/campus-life' });
  }
  return { open, busy: false };
}

export function CampusLifeButton({ className = '' }: { className?: string }) {
  return (
    <Button variant="ghost" size="sm" className={className} asChild>
      <Link to="/campus-life" aria-label="Campulse Life" title="Campulse Life">
        <Compass />
        Campus Life
      </Link>
    </Button>
  );
}
