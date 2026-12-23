import { createFileRoute } from '@tanstack/react-router';

const BASE_URL = 'https://mycampulse.app';

const MARKET_PATHS = [
  '/market',
  '/market/map',
  '/market/buka',
  '/market/new-market',
  '/market/flea',
  '/market/safe-zones',
];

// Public, sign-in-free pages that search engines should discover.
const PUBLIC_PATHS = [
  '/', '/about', '/blogs', '/contact', '/corrections', '/directory', '/events',
  '/opportunities', '/graduate-opportunities', '/guidelines', '/privacy',
  '/relationship', '/advertise', '/members', '/search',
  ...MARKET_PATHS,
];

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const reqUrl = new URL(request.url);
        const isMarketHost = reqUrl.hostname.toLowerCase().startsWith('market.');
        const base = isMarketHost ? `https://${reqUrl.hostname}` : BASE_URL;
        const paths = isMarketHost ? ['/', ...MARKET_PATHS] : PUBLIC_PATHS;
        const urls = paths.map((p) => `<url><loc>${base}${p === '/' ? '/' : p}</loc></url>`).join('');
        const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
        return new Response(xml, {
          headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' },
        });
      },
    },
  },
});
