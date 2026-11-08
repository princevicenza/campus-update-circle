/** Turns a lecture video link into something playable inside Campus Pulse. */
export type VideoSource = { type: 'iframe' | 'file'; src: string } | null;

export function videoSource(raw: string): VideoSource {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtu.be') { const id = u.pathname.slice(1).split('/')[0]; return id ? { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` } : null; }
  if (host === 'youtube.com') {
    const id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    return id ? { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` } : null;
  }
  if (host === 'vimeo.com') { const id = u.pathname.match(/^\/(\d+)/)?.[1]; return id ? { type: 'iframe', src: `https://player.vimeo.com/video/${id}` } : null; }
  if (host === 'drive.google.com') { const id = u.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || u.searchParams.get('id'); return id ? { type: 'iframe', src: `https://drive.google.com/file/d/${id}/preview` } : null; }
  if (/\.(mp4|webm|ogg|mov)$/i.test(u.pathname)) return { type: 'file', src: u.toString() };
  return null;
}
