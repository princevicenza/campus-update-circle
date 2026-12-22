import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import {
  INITIAL_ITEMS,
  INITIAL_RUNNER_JOBS,
  INITIAL_SHOPS,
  calculateEscrowServiceFee,
  calculatePaystackBuyerFee,
  calculateRunnerDeliveryFee,
  calculateRunnerNetPayout,
  generatePin,
  type CartLine,
  type EscrowOrder,
  type MarketItem,
  type MarketShop,
  type MarketZoneId,
  type OrderStatus,
  type RunnerJob,
} from './data';

const STORAGE_KEY = 'campulse_market_state_v1';

// Helper for querying newly-migrated Market tables before Supabase types.ts is regenerated
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export interface GlobalPromo {
  code: string;
  discountPct: number;
  active: boolean;
}

interface PersistedState {
  walletBalance: number;
  shops: MarketShop[];
  items: MarketItem[];
  cart: CartLine[];
  orders: EscrowOrder[];
  runnerJobs: RunnerJob[];
  globalPromos: GlobalPromo[];
  announcementDismissed: boolean;
}

const DEFAULT_PROMOS: GlobalPromo[] = [{ code: 'CAMPULSE5', discountPct: 5, active: false }];

const DEFAULT_STATE: PersistedState = {
  walletBalance: 0,
  shops: INITIAL_SHOPS,
  items: INITIAL_ITEMS,
  cart: [],
  orders: [],
  runnerJobs: INITIAL_RUNNER_JOBS,
  globalPromos: DEFAULT_PROMOS,
  announcementDismissed: false,
};

interface MarketContextValue extends PersistedState {
  supabaseSynced: boolean;
  activeGlobalPromo: GlobalPromo | null;
  topUpDemoWallet: (amount?: number) => void;
  dismissAnnouncement: () => void;
  addToCart: (itemId: string, quantity?: number) => void;
  updateCartQty: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  checkoutEscrow: (opts: {
    meetupZone: string;
    deliveryMode: 'pickup' | 'runner';
    discountPct?: number;
  }) => { ok: true; order: EscrowOrder } | { ok: false; error: string };
  recordVerifiedPaystackOrder: (opts: {
    reference: string;
    meetupZone: string;
    deliveryMode: 'pickup' | 'runner';
    items: EscrowOrder['items'];
    total: number;
    runnerFee: number;
    gatewayFee?: number;
    sellerPayout?: number;
    shopId?: string;
    buyerEmail?: string;
  }) => EscrowOrder;
  markOrderReady: (orderId: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  reportOrderDispute: (orderId: string, reason: string) => void;
  markOrdersPaidOut: (orderIds: string[], mode: 'paid_instant' | 'paid_batch') => void;
  submitOrderReview: (orderId: string, rating: number, reviewText?: string) => void;
  verifyOrderPin: (orderId: string, enteredPin: string) => boolean;
  registerShop: (shop: Omit<MarketShop, 'id' | 'rating' | 'verified' | 'isOpen'>) => MarketShop;
  updateShopPayout: (
    shopId: string,
    payout: { bankName: string; accountNumber: string; accountName: string },
  ) => void;
  updateShopPromo: (shopId: string, promoCode: string, promoDiscountPct: number) => void;
  upsertGlobalPromo: (code: string, discountPct: number) => void;
  toggleGlobalPromo: (code: string) => void;
  deleteGlobalPromo: (code: string) => void;
  toggleShopOpen: (shopId: string) => void;
  toggleShopFeatured: (shopId: string) => void;
  toggleShopPro: (shopId: string) => void;
  addMarketItem: (item: Omit<MarketItem, 'id'>) => MarketItem;
  updateMarketItem: (
    itemId: string,
    patch: { title?: string; price?: number; inStock?: boolean; description?: string },
  ) => void;
  deleteMarketItem: (itemId: string) => void;
  claimRunnerJob: (
    jobId: string,
    initialLoc?: { lat: number; lng: number; checkpoint?: string },
  ) => void;
  updateRunnerLocation: (
    jobId: string,
    loc: { lat: number; lng: number; checkpoint?: string },
  ) => void;
  completeRunnerJob: (jobId: string) => void;
  uploadMarketImage: (file: File) => Promise<string>;
  resetDemoMarket: () => void;
}

const MarketContext = createContext<MarketContextValue | null>(null);

function mapShopRow(r: Record<string, unknown>): MarketShop {
  return {
    id: String(r.id),
    ownerId: r.owner_id ? String(r.owner_id) : undefined,
    name: String(r.name ?? ''),
    zone: (r.zone as MarketZoneId) ?? 'new-market',
    landmark: String(r.landmark ?? 'New Market'),
    locationNote: String(r.location_note ?? ''),
    bukaSpotId: r.buka_spot_id ? String(r.buka_spot_id) : undefined,
    category: String(r.category ?? 'General'),
    rating: Number(r.rating ?? 5),
    verified: Boolean(r.verified ?? true),
    isOpen: Boolean(r.is_open ?? true),
    ownerName: String(r.owner_name ?? ''),
    imageUrl: r.image_url ? String(r.image_url) : undefined,
    bankName: r.bank_name ? String(r.bank_name) : undefined,
    accountNumber: r.account_number ? String(r.account_number) : undefined,
    accountName: r.account_name ? String(r.account_name) : undefined,
  };
}

function mapItemRow(r: Record<string, unknown>): MarketItem {
  return {
    id: String(r.id),
    shopId: String(r.shop_id),
    sellerId: r.seller_id ? String(r.seller_id) : undefined,
    title: String(r.title ?? ''),
    description: String(r.description ?? ''),
    price: Number(r.price ?? 0),
    category: String(r.category ?? 'General'),
    zone: (r.zone as MarketZoneId) ?? 'new-market',
    landmark: String(r.landmark ?? 'New Market'),
    condition: (r.condition as MarketItem['condition']) ?? 'New',
    inStock: Boolean(r.in_stock ?? true),
    emoji: String(r.emoji ?? '🛍️'),
    imageUrl: r.image_url ? String(r.image_url) : undefined,
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
  };
}

function mapOrderRow(r: Record<string, unknown>): EscrowOrder {
  return {
    id: String(r.id),
    buyerId: r.buyer_id ? String(r.buyer_id) : undefined,
    shopId: r.shop_id ? String(r.shop_id) : undefined,
    createdAt: String(r.created_at ?? new Date().toISOString()),
    items: Array.isArray(r.items) ? (r.items as EscrowOrder['items']) : [],
    total: Number(r.total ?? 0),
    meetupZone: String(r.meetup_zone ?? ''),
    deliveryMode: (r.delivery_mode as 'pickup' | 'runner') ?? 'pickup',
    runnerFee: Number(r.runner_fee ?? 0),
    pin: String(r.pin ?? '0000'),
    status: (r.status as OrderStatus) ?? 'escrow_held',
  };
}

function mapJobRow(r: Record<string, unknown>): RunnerJob {
  return {
    id: String(r.id),
    orderId: String(r.order_id ?? ''),
    pickupFrom: String(r.pickup_from ?? ''),
    dropoffTo: String(r.dropoff_to ?? ''),
    fee: Number(r.fee ?? 500),
    itemSummary: String(r.item_summary ?? ''),
    status: (r.status as RunnerJob['status']) ?? 'open',
    runnerLat: typeof r.runner_lat === 'number' ? r.runner_lat : undefined,
    runnerLng: typeof r.runner_lng === 'number' ? r.runner_lng : undefined,
    runnerCheckpoint: r.runner_checkpoint ? String(r.runner_checkpoint) : undefined,
    runnerUpdatedAt: r.runner_updated_at ? String(r.runner_updated_at) : undefined,
  };
}

function mergeById<T extends { id: string }>(remote: T[], fallback: T[]): T[] {
  if (!remote.length) return fallback;
  const seen = new Set(remote.map((x) => x.id));
  return [...remote, ...fallback.filter((x) => !seen.has(x.id))];
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });
}

export function MarketProvider({ children }: { children: ReactNode }) {
  const { user } = useStudent();
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [supabaseSynced, setSupabaseSynced] = useState(false);

  // 1. Hydrate localStorage cache immediately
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
          globalPromos:
            Array.isArray(parsed.globalPromos) && parsed.globalPromos.length
              ? parsed.globalPromos
              : DEFAULT_PROMOS,
          announcementDismissed: Boolean(parsed.announcementDismissed),
        });
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  // 2. Sync live data from Supabase tables
  useEffect(() => {
    let active = true;
    async function syncFromSupabase() {
      try {
        const [shopsRes, itemsRes, promosRes] = await Promise.all([
          db.from('market_shops').select('*').order('created_at', { ascending: false }),
          db.from('market_items').select('*').order('created_at', { ascending: false }),
          db.from('market_global_promos').select('*').order('created_at', { ascending: false }),
        ]);

        if (!active) return;
        if (shopsRes.error || itemsRes.error) return;

        const remoteShops = (shopsRes.data ?? []).map(mapShopRow);
        const remoteItems = (itemsRes.data ?? []).map(mapItemRow);
        const remotePromos: GlobalPromo[] = !promosRes.error
          ? (promosRes.data ?? []).map((p: Record<string, unknown>) => ({
              code: String(p.code ?? ''),
              discountPct: Number(p.discount_pct ?? 5),
              active: Boolean(p.active ?? true),
            }))
          : [];

        let remoteOrders: EscrowOrder[] = [];
        let remoteJobs: RunnerJob[] = [];

        if (user) {
          const [ordersRes, jobsRes] = await Promise.all([
            db.from('market_orders').select('*').order('created_at', { ascending: false }),
            db.from('market_runner_jobs').select('*').order('created_at', { ascending: false }),
          ]);
          if (!ordersRes.error) remoteOrders = (ordersRes.data ?? []).map(mapOrderRow);
          if (!jobsRes.error) remoteJobs = (jobsRes.data ?? []).map(mapJobRow);
        }

        if (!active) return;
        setSupabaseSynced(true);
        setState((prev) => ({
          ...prev,
          // Hide demo seed shops/items automatically once real shops exist in Supabase
          shops: remoteShops.length > 0 ? remoteShops : prev.shops,
          items: remoteShops.length > 0 ? remoteItems : prev.items,
          orders: remoteOrders.length ? mergeById(remoteOrders, prev.orders) : prev.orders,
          runnerJobs: remoteJobs.length
            ? mergeById(remoteJobs, prev.runnerJobs)
            : prev.runnerJobs,
          globalPromos: remotePromos.length ? remotePromos : prev.globalPromos,
        }));
      } catch {
        // Keep local fallback when offline or unmigrated
      }
    }
    void syncFromSupabase();

    // Realtime alerts for new orders and runner jobs
    const channel = supabase
      .channel('market-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'market_orders' },
        (payload) => {
          const order = mapOrderRow(payload.new as Record<string, unknown>);
          setState((prev) => ({
            ...prev,
            orders: mergeById([order], prev.orders),
          }));
          toast.info(`New escrow order ${order.id} received!`);
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'market_runner_jobs' },
        (payload) => {
          const job = mapJobRow(payload.new as Record<string, unknown>);
          setState((prev) => ({
            ...prev,
            runnerJobs: mergeById([job], prev.runnerJobs),
          }));
          toast.info(`New Campus Runner job: ${job.pickupFrom} → ${job.dropoffTo}`);
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'market_runner_jobs' },
        (payload) => {
          const job = mapJobRow(payload.new as Record<string, unknown>);
          setState((prev) => ({
            ...prev,
            runnerJobs: prev.runnerJobs.map((j) => (j.id === job.id ? job : j)),
          }));
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [user?.id]);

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

  function persistOrderToSupabase(order: EscrowOrder, job?: RunnerJob, buyerEmail?: string) {
    void db.from('market_orders').insert({
      id: order.id,
      buyer_id: user?.id ?? null,
      buyer_email: buyerEmail ?? user?.email ?? null,
      shop_id: order.shopId ?? null,
      items: order.items,
      total: order.total,
      runner_fee: order.runnerFee,
      meetup_zone: order.meetupZone,
      delivery_mode: order.deliveryMode,
      pin: order.pin,
      status: order.status,
      paystack_reference: order.id.startsWith('mkt_') ? order.id : null,
    });
    if (job) {
      void db.from('market_runner_jobs').insert({
        id: job.id,
        order_id: job.orderId,
        pickup_from: job.pickupFrom,
        dropoff_to: job.dropoffTo,
        fee: job.fee,
        item_summary: job.itemSummary,
        status: job.status,
      });
    }
  }

  function checkoutEscrow(opts: {
    meetupZone: string;
    deliveryMode: 'pickup' | 'runner';
    discountPct?: number;
  }): { ok: true; order: EscrowOrder } | { ok: false; error: string } {
    if (!state.cart.length) {
      return { ok: false, error: 'Your cart is empty.' };
    }
    const firstItem = state.items.find((i) => i.id === state.cart[0]?.itemId);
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

    const baseSubtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const markupPct = activeGlobalPromo?.discountPct ?? 0;
    const markupAmount = markupPct > 0 ? Math.round((baseSubtotal * markupPct) / 100) : 0;
    const markedUpSubtotal = baseSubtotal + markupAmount;
    const pct = opts.discountPct ?? 0;
    const discount =
      pct > 0
        ? pct === markupPct
          ? markupAmount
          : Math.round((markedUpSubtotal * pct) / 100)
        : 0;
    const runnerFee =
      opts.deliveryMode === 'runner' ? calculateRunnerDeliveryFee(baseSubtotal) : 0;
    const preFeeTotal = Math.max(0, markedUpSubtotal - discount + runnerFee);
    const gatewayFee = calculatePaystackBuyerFee(preFeeTotal) + calculateEscrowServiceFee(preFeeTotal);
    const total = preFeeTotal + gatewayFee;

    if (state.walletBalance < total) {
      return {
        ok: false,
        error: `Insufficient demo wallet balance. Top up your Demo wallet in the header or on this page.`,
      };
    }

    const order: EscrowOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      buyerId: user?.id,
      shopId: firstItem?.shopId,
      createdAt: new Date().toISOString(),
      items: lines,
      total,
      meetupZone: opts.meetupZone,
      deliveryMode: opts.deliveryMode,
      runnerFee,
      gatewayFee,
      sellerPayout: baseSubtotal,
      pin: generatePin(),
      status: opts.deliveryMode === 'runner' ? 'runner_assigned' : 'escrow_held',
    };

    const newJob: RunnerJob | undefined =
      opts.deliveryMode === 'runner'
        ? {
            id: `job-${Date.now()}`,
            orderId: order.id,
            pickupFrom: lines[0]?.shopName ?? 'Campus Shop',
            dropoffTo: opts.meetupZone,
            fee: calculateRunnerNetPayout(runnerFee),
            itemSummary: `${lines.reduce((s, l) => s + l.quantity, 0)}× ${lines[0]?.title ?? 'Order'}`,
            status: 'open',
          }
        : undefined;

    persistOrderToSupabase(order, newJob);

    setState((prev) => ({
      ...prev,
      walletBalance: prev.walletBalance - total,
      cart: [],
      orders: [order, ...prev.orders],
      runnerJobs: newJob ? [newJob, ...prev.runnerJobs] : prev.runnerJobs,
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
    gatewayFee?: number;
    sellerPayout?: number;
    shopId?: string;
    buyerEmail?: string;
  }): EscrowOrder {
    const existing = state.orders.find((o) => o.id === opts.reference);
    if (existing) return existing;

    const order: EscrowOrder = {
      id: opts.reference,
      buyerId: user?.id,
      shopId: opts.shopId,
      createdAt: new Date().toISOString(),
      items: opts.items,
      total: opts.total,
      meetupZone: opts.meetupZone,
      deliveryMode: opts.deliveryMode,
      runnerFee: opts.runnerFee,
      gatewayFee: opts.gatewayFee,
      sellerPayout: opts.sellerPayout,
      pin: generatePin(),
      status: opts.deliveryMode === 'runner' ? 'runner_assigned' : 'escrow_held',
    };

    const newJob: RunnerJob | undefined =
      opts.deliveryMode === 'runner'
        ? {
            id: `job-${Date.now()}`,
            orderId: order.id,
            pickupFrom: opts.items[0]?.shopName ?? 'Campus Shop',
            dropoffTo: opts.meetupZone,
            fee: calculateRunnerNetPayout(opts.runnerFee),
            itemSummary: `${opts.items.reduce((s, l) => s + l.quantity, 0)}× ${opts.items[0]?.title ?? 'Order'}`,
            status: 'open',
          }
        : undefined;

    persistOrderToSupabase(order, newJob, opts.buyerEmail);

    setState((prev) => ({
      ...prev,
      cart: [],
      orders: [order, ...prev.orders],
      runnerJobs: newJob ? [newJob, ...prev.runnerJobs] : prev.runnerJobs,
    }));

    return order;
  }

  function markOrderReady(orderId: string) {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'ready_for_pickup' } : o,
      ),
    }));
    void db.from('market_orders').update({ status: 'ready_for_pickup' }).eq('id', orderId);
  }

  function updateOrderStatus(orderId: string, status: OrderStatus) {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
    }));
    void db.from('market_orders').update({ status }).eq('id', orderId);
  }

  function reportOrderDispute(orderId: string, reason: string) {
    const cleanReason = reason.trim() || 'Buyer reported an issue with delivery or item.';
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'disputed', disputeReason: cleanReason } : o,
      ),
    }));
    void db.from('market_orders').update({ status: 'disputed' }).eq('id', orderId);
  }

  function markOrdersPaidOut(orderIds: string[], mode: 'paid_instant' | 'paid_batch') {
    const idSet = new Set(orderIds);
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (idSet.has(o.id) ? { ...o, payoutStatus: mode } : o)),
    }));
  }

  function submitOrderReview(orderId: string, rating: number, reviewText?: string) {
    const target = state.orders.find((o) => o.id === orderId);
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, rating, reviewText: reviewText?.trim() } : o,
      ),
      shops: target?.shopId
        ? prev.shops.map((s) =>
            s.id === target.shopId
              ? { ...s, rating: Number(((s.rating + rating) / 2).toFixed(1)) }
              : s,
          )
        : prev.shops,
    }));
    if (target?.shopId) {
      const shop = state.shops.find((s) => s.id === target.shopId);
      if (shop) {
        const nextRating = Number(((shop.rating + rating) / 2).toFixed(1));
        void db.from('market_shops').update({ rating: nextRating }).eq('id', shop.id);
      }
    }
  }

  function verifyOrderPin(orderId: string, enteredPin: string): boolean {
    const target = state.orders.find((o) => o.id === orderId);
    if (!target || target.pin !== enteredPin.trim()) return false;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status: 'completed' } : o)),
    }));
    void db.from('market_orders').update({ status: 'completed' }).eq('id', orderId);
    return true;
  }

  function registerShop(
    shop: Omit<MarketShop, 'id' | 'rating' | 'verified' | 'isOpen'>,
  ): MarketShop {
    const created: MarketShop = {
      ...shop,
      ownerId: user?.id ?? shop.ownerId,
      id: `shop-${Date.now()}`,
      rating: 5.0,
      verified: true,
      isOpen: true,
    };
    setState((prev) => ({
      ...prev,
      shops: [created, ...prev.shops],
    }));
    void db.from('market_shops').insert({
      id: created.id,
      owner_id: user?.id ?? null,
      name: created.name,
      zone: created.zone,
      landmark: created.landmark,
      location_note: created.locationNote,
      buka_spot_id: created.bukaSpotId ?? null,
      category: created.category,
      owner_name: created.ownerName,
      bank_name: created.bankName ?? '',
      account_number: created.accountNumber ?? '',
      account_name: created.accountName ?? '',
      image_url: created.imageUrl ?? null,
      rating: created.rating,
      verified: created.verified,
      is_open: created.isOpen,
    });
    return created;
  }

  function updateShopPayout(
    shopId: string,
    payout: { bankName: string; accountNumber: string; accountName: string },
  ) {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) => (s.id === shopId ? { ...s, ...payout } : s)),
    }));
    void db
      .from('market_shops')
      .update({
        bank_name: payout.bankName,
        account_number: payout.accountNumber,
        account_name: payout.accountName,
      })
      .eq('id', shopId);
  }

  function updateShopPromo(shopId: string, promoCode: string, promoDiscountPct: number) {
    const cleanCode = promoCode.trim().toUpperCase();
    const pct = Math.max(0, Math.min(50, Math.round(promoDiscountPct)));
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) =>
        s.id === shopId
          ? { ...s, promoCode: cleanCode || undefined, promoDiscountPct: cleanCode ? pct : 0 }
          : s,
      ),
    }));
  }

  function upsertGlobalPromo(code: string, discountPct: number) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    const pct = Math.max(1, Math.min(50, Math.round(discountPct)));
    setState((prev) => {
      const exists = prev.globalPromos.some((p) => p.code === clean);
      return {
        ...prev,
        globalPromos: exists
          ? prev.globalPromos.map((p) =>
              p.code === clean ? { ...p, discountPct: pct, active: true } : p,
            )
          : [{ code: clean, discountPct: pct, active: true }, ...prev.globalPromos],
      };
    });
    void db.from('market_global_promos').upsert({
      code: clean,
      discount_pct: pct,
      active: true,
    });
  }

  function toggleGlobalPromo(code: string) {
    const current = state.globalPromos.find((p) => p.code === code);
    const nextActive = !(current?.active ?? true);
    setState((prev) => ({
      ...prev,
      globalPromos: prev.globalPromos.map((p) =>
        p.code === code ? { ...p, active: nextActive } : p,
      ),
    }));
    void db.from('market_global_promos').update({ active: nextActive }).eq('code', code);
  }

  function deleteGlobalPromo(code: string) {
    setState((prev) => ({
      ...prev,
      globalPromos: prev.globalPromos.filter((p) => p.code !== code),
    }));
    void db.from('market_global_promos').delete().eq('code', code);
  }

  function toggleShopOpen(shopId: string) {
    const current = state.shops.find((s) => s.id === shopId);
    const nextOpen = !(current?.isOpen ?? true);
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) => (s.id === shopId ? { ...s, isOpen: nextOpen } : s)),
    }));
    void db.from('market_shops').update({ is_open: nextOpen }).eq('id', shopId);
  }

  function toggleShopFeatured(shopId: string) {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) => (s.id === shopId ? { ...s, isFeatured: !s.isFeatured } : s)),
    }));
  }

  function toggleShopPro(shopId: string) {
    const current = state.shops.find((s) => s.id === shopId);
    const nextPro = !(current?.isPro ?? false);
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) =>
        s.id === shopId ? { ...s, isPro: nextPro, verified: nextPro } : s,
      ),
    }));
    void db.from('market_shops').update({ verified: nextPro }).eq('id', shopId);
  }

  function updateMarketItem(
    itemId: string,
    patch: { title?: string; price?: number; inStock?: boolean; description?: string },
  ) {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
    }));
    void db
      .from('market_items')
      .update({
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.price !== undefined ? { price: patch.price } : {}),
        ...(patch.inStock !== undefined ? { in_stock: patch.inStock } : {}),
        ...(patch.description !== undefined ? { description: patch.description } : {}),
      })
      .eq('id', itemId);
  }

  function deleteMarketItem(itemId: string) {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
      cart: prev.cart.filter((c) => c.itemId !== itemId),
    }));
    void db.from('market_items').delete().eq('id', itemId);
  }

  function addMarketItem(item: Omit<MarketItem, 'id'>): MarketItem {
    const created: MarketItem = {
      ...item,
      sellerId: user?.id ?? item.sellerId,
      id: `item-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      items: [created, ...prev.items],
    }));
    void db.from('market_items').insert({
      id: created.id,
      shop_id: created.shopId,
      seller_id: user?.id ?? null,
      title: created.title,
      description: created.description,
      price: created.price,
      category: created.category,
      zone: created.zone,
      landmark: created.landmark,
      condition: created.condition ?? 'New',
      in_stock: created.inStock,
      emoji: created.emoji,
      image_url: created.imageUrl ?? null,
      tags: created.tags,
    });
    return created;
  }

  function claimRunnerJob(
    jobId: string,
    initialLoc?: { lat: number; lng: number; checkpoint?: string },
  ) {
    const updatedAt = initialLoc ? new Date().toISOString() : undefined;
    setState((prev) => ({
      ...prev,
      runnerJobs: prev.runnerJobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: 'claimed',
              ...(initialLoc
                ? {
                    runnerLat: initialLoc.lat,
                    runnerLng: initialLoc.lng,
                    runnerCheckpoint: initialLoc.checkpoint,
                    runnerUpdatedAt: updatedAt,
                  }
                : {}),
            }
          : j,
      ),
    }));
    void db
      .from('market_runner_jobs')
      .update({
        status: 'claimed',
        runner_id: user?.id ?? null,
        ...(initialLoc
          ? {
              runner_lat: initialLoc.lat,
              runner_lng: initialLoc.lng,
              runner_checkpoint: initialLoc.checkpoint ?? null,
              runner_updated_at: updatedAt,
            }
          : {}),
      })
      .eq('id', jobId);
  }

  function updateRunnerLocation(
    jobId: string,
    loc: { lat: number; lng: number; checkpoint?: string },
  ) {
    const updatedAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      runnerJobs: prev.runnerJobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              runnerLat: loc.lat,
              runnerLng: loc.lng,
              runnerCheckpoint: loc.checkpoint,
              runnerUpdatedAt: updatedAt,
            }
          : j,
      ),
    }));
    void db
      .from('market_runner_jobs')
      .update({
        runner_lat: loc.lat,
        runner_lng: loc.lng,
        runner_checkpoint: loc.checkpoint ?? null,
        runner_updated_at: updatedAt,
      })
      .eq('id', jobId);
  }

  function completeRunnerJob(jobId: string) {
    const deliveredAt = new Date().toISOString();
    setState((prev) => {
      const job = prev.runnerJobs.find((j) => j.id === jobId);
      return {
        ...prev,
        walletBalance: prev.walletBalance + (job?.fee ?? 0),
        runnerJobs: prev.runnerJobs.map((j) =>
          j.id === jobId
            ? {
                ...j,
                status: 'delivered',
                runnerLat: undefined,
                runnerLng: undefined,
                runnerCheckpoint: 'Delivered — Tracking Stopped',
                runnerUpdatedAt: deliveredAt,
              }
            : j,
        ),
      };
    });
    void db
      .from('market_runner_jobs')
      .update({
        status: 'delivered',
        runner_lat: null,
        runner_lng: null,
        runner_checkpoint: 'Delivered — Tracking Stopped',
        runner_updated_at: deliveredAt,
      })
      .eq('id', jobId);
  }

  async function uploadMarketImage(file: File): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${user?.id ?? 'anon'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    try {
      const { error } = await supabase.storage.from('market-media').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (!error) {
        const { data } = supabase.storage.from('market-media').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // Fall back to data URL if storage bucket isn't migrated yet
    }
    return fileToDataUrl(file);
  }

  function resetDemoMarket() {
    setState(DEFAULT_STATE);
  }

  const activeGlobalPromo =
    state.globalPromos
      .filter((p) => p.active && p.discountPct > 0)
      .sort((a, b) => b.discountPct - a.discountPct)[0] ?? null;

  return (
    <MarketContext.Provider
      value={{
        ...state,
        supabaseSynced,
        activeGlobalPromo,
        topUpDemoWallet,
        dismissAnnouncement,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        checkoutEscrow,
        recordVerifiedPaystackOrder,
        markOrderReady,
        updateOrderStatus,
        reportOrderDispute,
        markOrdersPaidOut,
        submitOrderReview,
        verifyOrderPin,
        registerShop,
        updateShopPayout,
        updateShopPromo,
        upsertGlobalPromo,
        toggleGlobalPromo,
        deleteGlobalPromo,
        toggleShopOpen,
        toggleShopFeatured,
        toggleShopPro,
        addMarketItem,
        updateMarketItem,
        deleteMarketItem,
        claimRunnerJob,
        updateRunnerLocation,
        completeRunnerJob,
        uploadMarketImage,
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
