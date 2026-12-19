import { Link, useNavigate } from '@tanstack/react-router';
import { Store } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function useOpenMarket() {
  const navigate = useNavigate();
  async function open() {
    await navigate({ to: '/market' });
  }
  return { open, busy: false };
}

export function MarketButton({ className = '' }: { className?: string }) {
  return (
    <Button variant="ghost" size="sm" className={className} asChild>
      <Link to="/market" aria-label="Campulse Market" title="Campulse Market">
        <Store />
        Market
      </Link>
    </Button>
  );
}
