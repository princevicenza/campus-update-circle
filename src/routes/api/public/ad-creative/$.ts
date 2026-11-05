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
        // Only serve files that belong to a paid, currently running ad.
        const nowIso = new Date().toISOString();
        const { data: live } = await supabaseAdmin.from('ads').select('image_url')
          .eq('status', 'active').lte('starts_at', nowIso).gt('ends_at', nowIso)
          .like('image_url', `%/ad-creative/${path}`).limit(1);
        if (!live?.length) return new Response('Not found', { status: 404 });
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
