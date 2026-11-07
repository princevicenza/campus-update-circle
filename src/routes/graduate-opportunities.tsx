import { createFileRoute } from '@tanstack/react-router';
import { Listings } from '@/components/campus/ListPages';
import { campusQuery, pageHead } from '@/lib/campus/queries';
export const Route = createFileRoute('/graduate-opportunities')({
  head: () => pageHead('Graduate opportunities', 'Jobs, graduate programmes, postgraduate scholarships and opportunities after school for OAU graduates.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(campusQuery),
  component: () => <Listings type="Opportunities" graduate />,
});