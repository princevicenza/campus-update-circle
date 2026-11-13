import { Video } from 'lucide-react';
import { streamEmbedUrl } from '@/lib/campus/live-sessions';

export function LiveStreamPlayer({ provider, link, sessionId, displayName, title, fallback }: { provider: string; link: string; sessionId: string; displayName?: string; title: string; fallback: string }) {
  const src = streamEmbedUrl(provider, link, sessionId, displayName);
  if (!src) return <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl bg-secondary p-6 text-center"><Video className="size-10 text-primary" /><p className="mt-3 max-w-md text-sm text-muted-foreground">{fallback}</p></div>;
  return <div className="aspect-video w-full overflow-hidden rounded-xl bg-secondary">
    <iframe src={src} title={title} className="size-full" allow="autoplay; camera; microphone; fullscreen; display-capture; encrypted-media; picture-in-picture" allowFullScreen />
  </div>;
}
