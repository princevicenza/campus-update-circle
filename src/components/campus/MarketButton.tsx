import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/components/campus/AuthProvider';
import { createMarketTicket } from '@/lib/campus/market.functions';
import { MARKET_URL } from '@/lib/campus/market-ticket';

export function useOpenMarket() {
  const { user } = useStudent();
  const sign = useServerFn(createMarketTicket);
  const [busy, setBusy] = useState(false);
  async function open() {
    if (!user) { window.location.href = MARKET_URL; return; }
    setBusy(true);
    try { const r = await sign(); window.location.href = r.url; }
    catch { window.location.href = MARKET_URL; }
    finally { setBusy(false); }
  }
  return { open, busy };
}

export function MarketButton({ className = '' }: { className?: string }) {
  const { open, busy } = useOpenMarket();
  return <Button variant="ghost" size="sm" className={className} onClick={open} disabled={busy} aria-label="Open Campulse Market" title="Campulse Market"><Store />Market</Button>;
}
