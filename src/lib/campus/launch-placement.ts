export const launchPlacements = ['top', 'bottom'] as const;

// Launch video house promotion has been retired.
export function getLaunchAds() {
  return [] as Array<{
    id: string;
    business: string;
    headline: string;
    body: string;
    image_url: string;
    link_url: string;
    placement: (typeof launchPlacements)[number];
  }>;
}
import iseVideo from '@/assets/videos/oau-ise4-homecoming.mp4.asset.json';

// ISE 4.0 runs 25–27 Nov 2026; the promotion stops at midnight Lagos time after the last day.
export const iseAdEndsAt = new Date('2026-11-28T00:00:00+01:00');

export function getEventAds(now: Date = new Date()) {
  if (now >= iseAdEndsAt) return [];
  return launchPlacements.map((placement) => ({
    id: `ise4-homecoming-${placement}`,
    business: 'OAU Advancement Office',
    headline: 'ISE 4.0 & OAU Alumni Global Homecoming 2026',
    body: '25–27 November 2026 at OAU, Ile-Ife. Capacity building, mentorship, networking and alumni celebration. Register now.',
    image_url: iseVideo.url,
    link_url: '/ise-homecoming',
    placement,
  }));
}
