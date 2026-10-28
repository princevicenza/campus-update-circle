import { createFileRoute } from '@tanstack/react-router';

// Read-only stream of advertiser-uploaded images from the private ad-creatives bucket.
export const Route = createFileRoute('/api/public/ad-creative/$')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? '';
        if (!path || path.includes('..') || !/^[a-zA-Z0-9._/-]+$/.test(path)) {
          return new Response('Not found', { status: 404 });
        }
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const { data, error } = await supabaseAdmin.storage.from('ad-creatives').download(path);
        if (error || !data) return new Response('Not found', { status: 404 });
        return new Response(data, {
          headers: {
            'content-type': data.type || 'image/jpeg',
            'cache-control': 'public, max-age=86400',
          },
        });
      },
    },
  },
});
