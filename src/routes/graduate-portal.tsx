import { createFileRoute } from '@tanstack/react-router';
import { PortalDashboard } from '@/components/campus/PortalDashboard';
import { campusQuery, pageHead } from '@/lib/campus/queries';
export const Route = createFileRoute('/graduate-portal')({
  head: () => pageHead('Graduate portal', 'After-school information, graduate opportunities, further study, events and your My Campulse community.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(campusQuery),
  component: () => <PortalDashboard graduate />,
});
