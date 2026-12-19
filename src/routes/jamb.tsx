import { createFileRoute } from '@tanstack/react-router';
import { JambPortal } from '@/components/campus/JambPortal';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/jamb')({
  head: () =>
    pageHead(
      'JAMB Portal for Jambites',
      'Practice JAMB UTME questions, take timed 4-subject CBT mock exams, check OAU subject combinations and estimate your admission aggregate.',
    ),
  component: JambPortal,
});
