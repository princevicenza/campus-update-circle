import launchVideo from '@/assets/videos/campulse-launch.mp4.asset.json';

export const launchPlacements = ['top', 'bottom'] as const;

// Owner-managed house promotion: deliberately has no paid-window expiry.
export function getLaunchAds() {
  return launchPlacements.map((placement) => ({
    id: `campulse-launch-${placement}`,
    business: 'Campulse',
    headline: 'Campulse — The Student Signal',
    body: 'Campus updates, student voices and Lecture Room. AI-generated launch film.',
    image_url: launchVideo.url,
    link_url: 'https://mycampulse.app',
    placement,
  }));
}