import { Outlet, createFileRoute } from '@tanstack/react-router';
import { CampusLifeShell } from '@/components/campus-life/CampusLifeShell';
import { OnboardingGate } from '@/components/campus-life/OnboardingGate';
import { CampusLifeProvider } from '@/lib/campus-life/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/campus-life')({
  head: () =>
    pageHead(
      'Campulse Life — Great Ife, run your semester.',
      'Your campus, live: OAU food spots, TDB hubs, events calendar, campus walk, semester simulator, games, and governance desks.',
    ),
  component: CampusLifeLayout,
});

function CampusLifeLayout() {
  return (
    <CampusLifeProvider>
      <CampusLifeShell>
        <OnboardingGate>
          <Outlet />
        </OnboardingGate>
      </CampusLifeShell>
    </CampusLifeProvider>
  );
}
