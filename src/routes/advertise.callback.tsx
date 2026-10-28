import { createFileRoute } from '@tanstack/react-router';
import { AdvertiseCallback } from '@/components/campus/Advertise';
import { pageHead } from '@/lib/campus/queries';
export const Route = createFileRoute('/advertise/callback')({
  head: () => pageHead('Confirming your advert payment.', 'Confirming your advert payment with Paystack.'),
  validateSearch: (search: Record<string, unknown>) => ({
    reference: typeof search['reference'] === 'string' ? search['reference'] : typeof search['trxref'] === 'string' ? search['trxref'] : '',
  }),
  component: function Callback() {
    const { reference } = Route.useSearch();
    return <AdvertiseCallback reference={reference} />;
  },
});
