import { createFileRoute } from '@tanstack/react-router';
import { AdvertisePage } from '@/components/campus/Advertise';
import { pageHead } from '@/lib/campus/queries';
export const Route = createFileRoute('/advertise')({
  head: () =>
    pageHead(
      'Reach the campus community.',
      'Create your advert, pay securely, and it goes live on the campus feed straight away — clearly labelled Sponsored.'
    ),
  component: AdvertisePage,
});
