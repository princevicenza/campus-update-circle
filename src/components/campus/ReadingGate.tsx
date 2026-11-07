import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Visitors see roughly the opening paragraphs before the sign-up wall. */
export const PREVIEW_CHARS = 350;

export function previewText(body: string, limit = PREVIEW_CHARS) {
  if (body.length <= limit) return body;
  const cut = body.slice(0, limit);
  const space = cut.lastIndexOf(' ');
  return (space > limit * 0.6 ? cut.slice(0, space) : cut).trimEnd() + '…';
}

export function ReadingGate({ kind = 'story' }: { kind?: 'story' | 'opportunity' | 'event' }) {
  const what = kind === 'opportunity' ? 'see full details and the application link' : kind === 'event' ? 'see full event details and links' : 'keep reading';
  return (
    <div className="relative -mt-16">
      <div className="h-16 bg-gradient-to-b from-transparent to-background" aria-hidden />
      <div className="rounded-lg border border-border bg-secondary p-6 text-center">
        <Lock className="mx-auto size-6 text-primary" />
        <h2 className="mt-3 text-xl">Create a free account to {what}.</h2>
        <p className="mt-2 text-sm text-muted-foreground">Join students and graduates across Great Ife. Free registration takes under 30 seconds.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Button asChild><Link to="/auth">Create free account <ArrowUpRight /></Link></Button>
          <Button asChild variant="outline"><Link to="/auth">Sign in</Link></Button>
        </div>
      </div>
    </div>
  );
}

export function GatedLinkButton({ href, signedIn, className, size }: { href: string; signedIn: boolean; className?: string; size?: 'sm' | 'default' }) {
  if (signedIn)
    return <Button asChild size={size} className={className}><a href={href} target="_blank" rel="noopener noreferrer">Apply / open link <ArrowUpRight /></a></Button>;
  return <Button asChild size={size} variant="outline" className={className}><Link to="/auth"><Lock />Sign in to open link</Link></Button>;
}
