import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Bell, Zap, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { campusQuery } from '@/lib/campus/queries';
import { latestUpdates, unreadCount, UPDATES_SEEN_KEY, UPDATES_PILL_KEY } from '@/lib/campus/updates-feed';

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h > 1 ? 's' : ''} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}

function useLatest() {
  const { data } = useQuery(campusQuery);
  return latestUpdates(data?.posts ?? []);
}

/** Header bell with a pulse dot until the visitor opens it. */
export function UpdatesBell() {
  const items = useLatest();
  const [seen, setSeen] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { setSeen(localStorage.getItem(UPDATES_SEEN_KEY)); setReady(true); }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const unread = ready ? unreadCount(items, seen) : 0;
  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && items[0]) { localStorage.setItem(UPDATES_SEEN_KEY, items[0].created_at); setSeen(items[0].created_at); }
  }
  return <div ref={box} className="relative">
    <Button variant="ghost" size="icon" className="relative" onClick={toggle} aria-label={unread ? `Updates, ${unread} new` : 'Updates'} title="Updates" aria-expanded={open}>
      <Bell />
      {unread > 0 && <span className="absolute right-1.5 top-1.5 flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive opacity-75" /><span className="relative inline-flex size-2.5 rounded-full bg-destructive" /></span>}
    </Button>
    {open && <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-lg">
      <p className="px-2 py-1 text-xs font-bold uppercase text-primary">Latest updates</p>
      {items.length === 0 ? <p className="px-2 py-3 text-sm text-muted-foreground">No updates yet.</p> :
        items.map(p => <Link key={p.id} to="/stories/$id" params={{ id: p.id }} onClick={() => setOpen(false)} className="block rounded-md px-2 py-2 hover:bg-secondary">
          <span className="line-clamp-2 text-sm font-semibold">{p.title}</span>
          <span className="text-[11px] text-muted-foreground">{p.category} · {ago(p.created_at)}</span>
        </Link>)}
    </div>}
  </div>;
}

/** Pill shown once per new story when a visitor opens the site. */
export function FreshUpdatePill() {
  const items = useLatest();
  const [show, setShow] = useState(false);
  const top = items[0];
  useEffect(() => {
    if (!top) return;
    const last = localStorage.getItem(UPDATES_PILL_KEY);
    const seen = localStorage.getItem(UPDATES_SEEN_KEY);
    if (!last && !seen) { localStorage.setItem(UPDATES_PILL_KEY, top.created_at); return; } // first ever visit: no noise
    if (last && new Date(top.created_at) <= new Date(last)) return;
    if (seen && new Date(top.created_at) <= new Date(seen)) return;
    localStorage.setItem(UPDATES_PILL_KEY, top.created_at);
    setShow(true);
    const t = setTimeout(() => setShow(false), 9000);
    return () => clearTimeout(t);
  }, [top?.id]);
  if (!show || !top) return null;
  return <div role="status" className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-3">
    <div className="flex max-w-xl items-center gap-2 rounded-full border border-border bg-ink py-2 pl-4 pr-2 text-sm text-on-ink shadow-lg">
      <Zap className="size-4 shrink-0 text-primary" />
      <Link to="/stories/$id" params={{ id: top.id }} onClick={() => setShow(false)} className="line-clamp-1">
        <span className="font-semibold">Just published:</span> {top.title} <span className="font-semibold text-primary">· Tap to read</span>
      </Link>
      <button type="button" aria-label="Dismiss" onClick={() => setShow(false)} className="rounded-full p-1 opacity-70 hover:opacity-100"><X className="size-4" /></button>
    </div>
  </div>;
}
