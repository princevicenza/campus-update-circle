import { describe, it, expect } from 'vitest';
import { adPrice, isAdLive, adsAllowed } from '@/lib/campus/data';
import { getLaunchAds } from '@/lib/campus/launch-placement';

describe('self-serve advertising rules', () => {
  it('keeps the launch video in both upper and lower placements without expiry', () => {
    const ads = getLaunchAds();
    expect(ads.map((ad) => ad.placement)).toEqual(['top', 'bottom']);
    expect(ads[0]?.image_url).toEqual(ads[1]?.image_url);
    expect(ads[0]?.image_url).toMatch(/campulse-launch\.mp4$/);
    expect(ads.every((ad) => !('ends_at' in ad))).toBe(true);
  });
  it('charges ₦15,000 per week for a top placement', () => {
    expect(adPrice('top', 1)).toBe(15000);
    expect(adPrice('top', 2)).toBe(30000);
  });

  it('charges ₦8,000 per week for a bottom placement', () => {
    expect(adPrice('bottom', 1)).toBe(8000);
    expect(adPrice('bottom', 4)).toBe(32000);
  });

  it('only shows ads that are active and within their paid window', () => {
    const now = Date.now();
    expect(isAdLive({ status: 'active', starts_at: new Date(now - 1000).toISOString(), ends_at: new Date(now + 1000).toISOString() })).toBe(true);
    expect(isAdLive({ status: 'pending', starts_at: null, ends_at: null })).toBe(false);
    expect(isAdLive({ status: 'active', starts_at: new Date(now - 2000).toISOString(), ends_at: new Date(now - 1000).toISOString() })).toBe(false);
  });

  it('never shows ads in Lecture Room or anonymous questions', () => {
    expect(adsAllowed('Lecture Room')).toBe(false);
    expect(adsAllowed('Anonymous questions')).toBe(false);
    expect(adsAllowed('Campus feed')).toBe(true);
  });
});

import { getEventAds } from '@/lib/campus/launch-placement';
describe('ISE 4.0 homecoming promotion', () => {
  it('shows in top and bottom spots during the programme', () => {
    expect(getEventAds(new Date('2026-11-27T22:00:00+01:00')).map(a => a.placement)).toEqual(['top', 'bottom']);
  });
  it('disappears once 27 November 2026 is over (Lagos time)', () => {
    expect(getEventAds(new Date('2026-11-28T00:00:00+01:00'))).toEqual([]);
  });
});
