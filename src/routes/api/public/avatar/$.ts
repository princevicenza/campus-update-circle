import { createFileRoute } from '@tanstack/react-router';

// Read-only stream of profile photos from the private avatars bucket.
// Only files currently set as a profile's photo are served.
export const Route = createFileRoute('/api/public/avatar/$')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? '';
        if (!path || path.includes('..') || !/^[a-zA-Z0-9._/-]+$/.test(path)) {
          return new Response('Not found', { status: 404 });
        }
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const { data: owner } = await supabaseAdmin.from('profiles').select('id').eq('avatar_url', path).limit(1);
        if (!owner?.length) return new Response('Not found', { status: 404 });
        const { data, error } = await supabaseAdmin.storage.from('avatars').download(path);
        if (error || !data) return new Response('Not found', { status: 404 });
        return new Response(data, {
          headers: { 'content-type': data.type || 'image/jpeg', 'cache-control': 'public, max-age=3600' },
        });
      },
    },
  },
});
