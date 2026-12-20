import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  INITIAL_ITEMS,
  INITIAL_RUNNER_JOBS,
  INITIAL_SHOPS,
  generatePin,
  type CartLine,
  type EscrowOrder,
  type MarketItem,
  type MarketShop,
  type RunnerJob,
} from './data';

const STORAGE_KEY = 'campulse_market_state_v1';

interface PersistedState {
  walletBalance: number;
  shops: MarketShop[];
  items: MarketItem[];
  cart: CartLine[];
  orders: EscrowOrder[];
  runnerJobs: RunnerJob[];
  announcementDismissed: boolean;
}

const DEFAULT_STATE: PersistedState = {
  walletBalance: 0,
  shops: INITIAL_SHOPS,
  items: INITIAL_ITEMS,
  cart: [],
  orders: [],
  runnerJobs: INITIAL_RUNNER_JOBS,
  announcementDismissed: false,
};

interface MarketContextValue extends PersistedState {
  topUpDemoWallet: (amount?: number) => void;
  dismissAnnouncement: () => void;
  addToCart: (itemId: string, quantity?: number) => void;
  updateCartQty: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  checkoutEscrow: (opts: {
    meetupZone: string;
    deliveryMode: 'pickup' | 'runner';
  }) => { ok: true; order: EscrowOrder } | { ok: false; error: string };
  recordVerifiedPaystackOrder: (opts: {
    reference: string;
    meetupZone: string;
    deliveryMode: 'pickup' | 'runner';
    items: EscrowOrder['items'];
    total: number;
    runnerFee: number;
  }) => EscrowOrder;
  verifyOrderPin: (orderId: string, enteredPin: string) => boolean;
  registerShop: (shop: Omit<MarketShop, 'id' | 'rating' | 'verified' | 'isOpen'>) => MarketShop;
  addMarketItem: (item: Omit<MarketItem, 'id'>) => MarketItem;
  claimRunnerJob: (jobId: string) => void;
  completeRunnerJob: (jobId: string) => void;
  resetDemoMarket: () => void;
}

const MarketContext = createContext<MarketContextValue | null>(null);

export function MarketProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        setState({
          walletBalance: typeof parsed.walletBalance === 'number' ? parsed.walletBalance : 0,
          shops: Array.isArray(parsed.shops) && parsed.shops.length ? parsed.shops : INITIAL_SHOPS,
          items: Array.isArray(parsed.items) && parsed.items.length ? parsed.items : INITIAL_ITEMS,
          cart: Array.isArray(parsed.cart) ? parsed.cart : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          runnerJobs:
            Array.isArray(parsed.runnerJobs) && parsed.runnerJobs.length
              ? parsed.runnerJobs
              : INITIAL_RUNNER_JOBS,
          announcementDismissed: Boolean(parsed.announcementDismissed),
        });
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state, hydrated]);

  function topUpDemoWallet(amount = 25000) {
    setState((prev) => ({ ...prev, walletBalance: prev.walletBalance + amount }));
  }

  function dismissAnnouncement() {
    setState((prev) => ({ ...prev, announcementDismissed: true }));
  }

  function addToCart(itemId: string, quantity = 1) {
    setState((prev) => {
      const existing = prev.cart.find((c) => c.itemId === itemId);
      const nextCart = existing
        ? prev.cart.map((c) => (c.itemId === itemId ? { ...c, quantity: c.quantity + quantity } : c))
        : [...prev.cart, { itemId, quantity }];
      return { ...prev, cart: nextCart };
    });
  }

  function updateCartQty(itemId: string, quantity: number) {
    setState((prev) => ({
      ...prev,
      cart:
        quantity <= 0
          ? prev.cart.filter((c) => c.itemId !== itemId)
          : prev.cart.map((c) => (c.itemId === itemId ? { ...c, quantity } : c)),
    }));
  }

  function removeFromCart(itemId: string) {
    setState((prev) => ({ ...prev, cart: prev.cart.filter((c) => c.itemId !== itemId) }));
  }

  function clearCart() {
    setState((prev) => ({ ...prev, cart: [] }));
  }

  function checkoutEscrow(opts: {
    meetupZone: string;
    deliveryMode: 'pickup' | 'runner';
  }): { ok: true; order: EscrowOrder } | { ok: false; error: string } {
    if (!state.cart.length) {
      return { ok: false, error: 'Your cart is empty.' };
    }
    const lines = state.cart
      .map((line) => {
        const item = state.items.find((i) => i.id === line.itemId);
        if (!item) return null;
        const shop = state.shops.find((s) => s.id === item.shopId);
        return {
          itemId: item.id,
          title: item.title,
          shopName: shop?.name ?? 'Campus Vendor',
          price: item.price,
          quantity: line.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const runnerFee = opts.deliveryMode === 'runner' ? 500 : 0;
    const total = subtotal + runnerFee;

    if (state.walletBalance < total) {
      return {
        ok: false,
        error: `Insufficient demo wallet balance. Top up your Demo wallet in the header or on this page.`,
      };
    }

    const order: EscrowOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      items: lines,
      total,
      meetupZone: opts.meetupZone,
      deliveryMode: opts.deliveryMode,
      runnerFee,
      pin: generatePin(),
      status: opts.deliveryMode === 'runner' ? 'runner_assigned' : 'escrow_held',
    };

    const nextJobs =
      opts.deliveryMode === 'runner'
        ? [
            {
              id: `job-${Date.now()}`,
              orderId: order.id,
              pickupFrom: lines[0]?.shopName ?? 'Campus Shop',
              dropoffTo: opts.meetupZone,
              fee: runnerFee,
              itemSummary: `${lines.reduce((s, l) => s + l.quantity, 0)}× ${lines[0]?.title ?? 'Order'}`,
              status: 'open' as const,
            },
            ...state.runnerJobs,
          ]
        : state.runnerJobs;

    setState((prev) => ({
      ...prev,
      walletBalance: prev.walletBalance - total,
      cart: [],
      orders: [order, ...prev.orders],
      runnerJobs: nextJobs,
    }));

    return { ok: true, order };
  }

  function recordVerifiedPaystackOrder(opts: {
    reference: string;
    meetupZone: string;
    deliveryMode: 'pickup' | 'runner';
    items: EscrowOrder['items'];
    total: number;
    runnerFee: number;
  }): EscrowOrder {
    const existing = state.orders.find((o) => o.id === opts.reference);
    if (existing) return existing;

    const order: EscrowOrder = {
      id: opts.reference,
      createdAt: new Date().toISOString(),
      items: opts.items,
      total: opts.total,
      meetupZone: opts.meetupZone,
      deliveryMode: opts.deliveryMode,
      runnerFee: opts.runnerFee,
      pin: generatePin(),
      status: opts.deliveryMode === 'runner' ? 'runner_assigned' : 'escrow_held',
    };

    const nextJobs =
      opts.deliveryMode === 'runner'
        ? [
            {
              id: `job-${Date.now()}`,
              orderId: order.id,
              pickupFrom: opts.items[0]?.shopName ?? 'Campus Shop',
              dropoffTo: opts.meetupZone,
              fee: opts.runnerFee,
              itemSummary: `${opts.items.reduce((s, l) => s + l.quantity, 0)}× ${opts.items[0]?.title ?? 'Order'}`,
              status: 'open' as const,
            },
            ...state.runnerJobs,
          ]
        : state.runnerJobs;

    setState((prev) => ({
      ...prev,
      cart: [],
      orders: [order, ...prev.orders],
      runnerJobs: nextJobs,
    }));

    return order;
  }

  function verifyOrderPin(orderId: string, enteredPin: string): boolean {
    const target = state.orders.find((o) => o.id === orderId);
    if (!target || target.pin !== enteredPin.trim()) return false;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status: 'completed' } : o)),
    }));
    return true;
  }

  function registerShop(
    shop: Omit<MarketShop, 'id' | 'rating' | 'verified' | 'isOpen'>,
  ): MarketShop {
    const created: MarketShop = {
      ...shop,
      id: `shop-${Date.now()}`,
      rating: 5.0,
      verified: true,
      isOpen: true,
    };
    setState((prev) => ({
      ...prev,
      shops: [created, ...prev.shops],
    }));
    return created;
  }

  function addMarketItem(item: Omit<MarketItem, 'id'>): MarketItem {
    const created: MarketItem = {
      ...item,
      id: `item-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      items: [created, ...prev.items],
    }));
    return created;
  }

  function claimRunnerJob(jobId: string) {
    setState((prev) => ({
      ...prev,
      runnerJobs: prev.runnerJobs.map((j) => (j.id === jobId ? { ...j, status: 'claimed' } : j)),
    }));
  }

  function completeRunnerJob(jobId: string) {
    setState((prev) => {
      const job = prev.runnerJobs.find((j) => j.id === jobId);
      return {
        ...prev,
        walletBalance: prev.walletBalance + (job?.fee ?? 0),
        runnerJobs: prev.runnerJobs.map((j) =>
          j.id === jobId ? { ...j, status: 'delivered' } : j,
        ),
      };
    });
  }

  function resetDemoMarket() {
    setState(DEFAULT_STATE);
  }

  return (
    <MarketContext.Provider
      value={{
        ...state,
        topUpDemoWallet,
        dismissAnnouncement,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        checkoutEscrow,
        recordVerifiedPaystackOrder,
        verifyOrderPin,
        registerShop,
        addMarketItem,
        claimRunnerJob,
        completeRunnerJob,
        resetDemoMarket,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket() {
  const ctx = useContext(MarketContext);
  if (!ctx) {
    throw new Error('useMarket must be used inside MarketProvider');
  }
  return ctx;
}
