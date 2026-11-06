import { createFileRoute } from '@tanstack/react-router';

// Read-only stream of post pictures from the private post-images bucket.
// Only files attached to a published post are served.
export const Route = createFileRoute('/api/public/post-image/$')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? '';
        if (!path || path.includes('..') || !/^[a-zA-Z0-9._/-]+$/.test(path)) {
          return new Response('Not found', { status: 404 });
        }
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const { data: live } = await supabaseAdmin.from('posts').select('id')
          .eq('status', 'published').eq('image_url', path).limit(1);
        if (!live?.length) return new Response('Not found', { status: 404 });
        const { data, error } = await supabaseAdmin.storage.from('post-images').download(path);
        if (error || !data) return new Response('Not found', { status: 404 });
        return new Response(data, {
          headers: { 'content-type': data.type || 'image/jpeg', 'cache-control': 'public, max-age=86400' },
        });
      },
    },
  },
});
