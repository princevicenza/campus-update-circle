import { describe, it, expect } from 'vitest';
import { videoSource } from '@/lib/campus/video';
describe('videoSource', () => {
  it('embeds YouTube links', () => expect(videoSource('https://youtu.be/abc123')?.src).toBe('https://www.youtube-nocookie.com/embed/abc123?rel=0'));
  it('embeds Drive videos', () => expect(videoSource('https://drive.google.com/file/d/XYZ/view')?.src).toBe('https://drive.google.com/file/d/XYZ/preview'));
  it('plays mp4 files', () => expect(videoSource('https://x.com/a.mp4')?.type).toBe('file'));
  it('rejects non-video links', () => expect(videoSource('https://example.com/page')).toBeNull());
});
