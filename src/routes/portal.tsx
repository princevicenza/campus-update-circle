import { createFileRoute } from '@tanstack/react-router';
import { PortalDashboard } from '@/components/campus/PortalDashboard';
import { campusQuery, pageHead } from '@/lib/campus/queries';
export const Route = createFileRoute('/portal')({
  head: () => pageHead('Student portal', 'Your My Campulse dashboard: profile, submissions, saved stories, reminders and notifications.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(campusQuery),
  component: PortalDashboard,
});
