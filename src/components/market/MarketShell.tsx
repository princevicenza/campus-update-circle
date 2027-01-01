import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import {
  Download,
  Home,
  MapPin,
  Megaphone,
  Menu,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { registerAppWorker } from '@/lib/campus/app-sw';
import { canApproveRoles } from '@/lib/campus/data';
import { useMarket } from '@/lib/market/store';

const DESKTOP_NAV = [
  { to: '/market', label: 'Home', exact: true },
  { to: '/market/map', label: 'Map', exact: false },
  { to: '/market/buka', label: 'New Buka', exact: false },
  { to: '/market/new-market', label: 'New Market', exact: false },
  { to: '/market/cart', label: 'Cart', exact: false },
  { to: '/market/orders', label: 'Orders', exact: false },
  { to: '/market/vendor', label: 'Shop Desk', exact: false },
  { to: '/market/runner', label: 'Runner', exact: false },
  { to: '/market/flea', label: 'Flea Market', exact: false },
  { to: '/market/safe-zones', label: 'Safe Zones', exact: false },
] as const;

const MOBILE_TABS = [
  { to: '/market', label: 'Home', icon: Home, exact: true },
  { to: '/market/map', label: 'Map', icon: MapPin, exact: false },
  { to: '/market/buka', label: 'Buka', icon: UtensilsCrossed, exact: false },
  { to: '/market/new-market', label: 'Market', icon: ShoppingBag, exact: false },
  { to: '/market/cart', label: 'Cart', icon: ShoppingCart, exact: false },
  { to: '/market/orders', label: 'Orders', icon: PackageCheck, exact: false },
] as const;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function MarketShell({ children }: { children: ReactNode }) {
  const { user } = useStudent();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledApp, setIsInstalledApp] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) {
      manifestLink.setAttribute('href', '/market-manifest.webmanifest');
    }
    const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitle) {
      appleTitle.setAttribute('content', 'Campulse Market');
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute('content', '#0d1b3d');
    }
    void registerAppWorker();

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true ||
      new URLSearchParams(window.location.search).get('app') === '1';
    if (standalone) setIsInstalledApp(true);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalledApp(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  async function handleInstallApp() {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalledApp(true);
        setInstallPrompt(null);
        toast.success('Campulse Market installed on your device!');
      }
      return;
    }
    toast.info('Tap your browser Share / Menu (⋮) button and select "Add to Home Screen" to install Campulse Market.');
  }
  const {
    cart,
    orders,
    runnerJobs,
    announcementDismissed,
    dismissAnnouncement,
  } = useMarket();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const pendingOrdersCount = orders.filter((o) => o.status !== 'completed').length;
  const openJobsCount = runnerJobs.filter((j) => j.status === 'open').length;

  const { data: roles = [] } = useQuery({
    queryKey: ['my-roles', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user!.id);
      return (data ?? []).map((r) => r.role);
    },
  });
  const isAdmin = canApproveRoles(roles);

  function isActive(to: string, exact: boolean) {
    if (exact) return pathname === to || pathname === `${to}/`;
    return pathname.startsWith(to);
  }

  return (
    <div className="market-theme min-h-screen bg-background text-foreground pb-20 md:pb-12">
      {/* Announcement Banner */}
      {!announcementDismissed && (
        <div className="bg-accent text-accent-foreground">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-xs font-semibold sm:text-sm">
            <div className="flex items-center gap-2">
              <Megaphone className="size-4 shrink-0" />
              <span>
                New Buka environmental sanitation: Saturday 7–10 AM. Shops open from 10 AM.
              </span>
            </div>
            <button
              type="button"
              onClick={dismissAnnouncement}
              aria-label="Dismiss announcement"
              className="rounded-md p-1 transition-colors hover:bg-black/10"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Dark-Navy Header */}
      <header className="sticky top-0 z-30 bg-primary text-primary-foreground shadow-sm">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-16 items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link to="/market" className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground shadow-xs">
                  <ShoppingBag className="size-5" />
                </span>
                <span className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
                  Campulse <span className="text-accent">Market</span>
                </span>
              </Link>
              <Link
                to="/"
                className="hidden rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/15 sm:inline-flex"
              >
                ← My Campulse
              </Link>
            </div>

            <div className="flex items-center gap-2">
              {!isInstalledApp && (
                <button
                  type="button"
                  onClick={() => void handleInstallApp()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  <Download className="size-3.5 text-accent" />
                  <span className="hidden sm:inline">Install App</span>
                  <span className="sm:hidden">App</span>
                </button>
              )}

              {user ? (
                <Link
                  to="/portal"
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-bold text-secondary-foreground transition hover:opacity-90"
                >
                  <ShieldCheck className="size-3.5" />
                  <span className="hidden sm:inline">Account</span>
                </Link>
              ) : (
                <Link
                  to="/market/join"
                  className="inline-flex items-center rounded-full bg-secondary px-3.5 py-1.5 text-xs font-bold text-secondary-foreground transition hover:opacity-90"
                >
                  Sign in
                </Link>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Open market menu"
                aria-expanded={mobileMenuOpen}
                className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20 md:hidden"
              >
                {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav
              aria-label="Mobile market links"
              className="grid grid-cols-2 gap-1.5 border-t border-white/10 py-3 md:hidden"
            >
              {[
                { to: '/market/vendor', label: 'Shop Desk' },
                { to: '/market/runner', label: 'Runner Desk' },
                { to: '/market/flea', label: 'Flea Market' },
                { to: '/market/safe-zones', label: 'Safe Zones' },
                ...(isAdmin ? [{ to: '/market/admin', label: 'Admin' }] : []),
                { to: '/', label: '← My Campulse' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          {/* Desktop 9-link navigation row */}
          <nav
            aria-label="Campulse Market navigation"
            className="hidden items-center gap-1 overflow-x-auto pb-3 md:flex"
          >
            {DESKTOP_NAV.map((item) => {
              const active = isActive(item.to, item.exact);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white/15 text-white shadow-xs'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.to === '/market/cart' && cartCount > 0 && (
                    <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-bold text-secondary-foreground">
                      {cartCount}
                    </span>
                  )}
                  {item.to === '/market/vendor' && pendingOrdersCount > 0 && (
                    <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                      {pendingOrdersCount}
                    </span>
                  )}
                  {item.to === '/market/runner' && openJobsCount > 0 && (
                    <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                      {openJobsCount}
                    </span>
                  )}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                to="/market/admin"
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive('/market/admin', false)
                    ? 'bg-accent text-accent-foreground shadow-xs'
                    : 'text-accent hover:bg-white/10'
                }`}
              >
                <ShieldCheck className="size-3.5" />
                Admin
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>

      {/* Mobile 6-tab Bottom Bar */}
      <nav
        aria-label="Mobile market navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-6">
          {MOBILE_TABS.map((tab) => {
            const active = isActive(tab.to, tab.exact);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`relative flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2.5 text-[10px] font-semibold ${
                  active ? 'text-secondary' : 'text-muted-foreground'
                }`}
              >
                <tab.icon className="size-4 shrink-0" />
                <span className="max-w-full truncate">{tab.label}</span>
                {tab.to === '/market/cart' && cartCount > 0 && (
                  <span className="absolute right-2.5 top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[9px] font-bold text-secondary-foreground">
                    {cartCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export { Tag };
