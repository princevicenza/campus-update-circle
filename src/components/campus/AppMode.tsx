import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Home, CalendarDays, MessageSquare, UserRound, LayoutGrid, WifiOff } from 'lucide-react';
import { registerAppWorker } from '@/lib/campus/app-sw';
import { useUnreadDMs } from '@/components/campus/DirectMessages';

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true || new URLSearchParams(window.location.search).get('app') === '1';
}

/** True when opened from the installed home-screen app. */
export function useAppMode() {
  const [app, setApp] = useState(false);
  useEffect(() => {
    const on = isStandalone();
    setApp(on);
    document.documentElement.classList.toggle('app-mode', on);
  }, []);
  return app;
}

export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const u = () => setOnline(navigator.onLine);
    u(); window.addEventListener('online', u); window.addEventListener('offline', u);
    return () => { window.removeEventListener('online', u); window.removeEventListener('offline', u); };
  }, []);
  return online;
}

/** Registers the offline worker once on the live site. */
export function OfflineSupport() {
  useEffect(() => { void registerAppWorker(); }, []);
  const online = useOnline();
  if (online) return null;
  return <div role="status" className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-ink px-3 py-1.5 text-[11px] font-semibold text-on-ink"><WifiOff className="size-3.5" /> Offline — showing your saved updates & schedule</div>;
}

export function AppBottomNav({ onMore }: { onMore: () => void }) {
  const { data: unread = 0 } = useUnreadDMs();
  const item = 'flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-muted-foreground [&.active]:text-primary';
  return (
    <nav aria-label="App navigation" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-background/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <Link to="/" activeOptions={{ exact: true }} className={item}><Home className="size-5" />Feed</Link>
      <Link to="/timetable" className={item}><CalendarDays className="size-5" />Timetable</Link>
      <Link to="/messages" search={{ to: undefined }} className={`${item} relative`}><MessageSquare className="size-5" />Messages{unread > 0 && <span className="absolute right-[calc(50%-18px)] top-1 rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">{unread > 9 ? '9+' : unread}</span>}</Link>
      <Link to="/portal" className={item}><UserRound className="size-5" />Portal</Link>
      <button type="button" onClick={onMore} className={item}><LayoutGrid className="size-5" />More</button>
    </nav>
  );
}
