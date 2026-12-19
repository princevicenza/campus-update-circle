import { Outlet, createFileRoute } from '@tanstack/react-router';
import { MarketShell } from '@/components/market/MarketShell';
import { MarketProvider } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market')({
  head: () =>
    pageHead(
      'Campulse Market — Every campus shop, mapped. Every naira, protected.',
      'Buy, sell, and discover trusted student vendors across Obafemi Awolowo University with escrow protection and 4-digit handover PINs.',
    ),
  component: MarketLayout,
});

function MarketLayout() {
  return (
    <MarketProvider>
      <MarketShell>
        <Outlet />
      </MarketShell>
    </MarketProvider>
  );
}
