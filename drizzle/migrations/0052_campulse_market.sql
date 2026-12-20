-- Campulse Market tables and public media bucket

CREATE TABLE IF NOT EXISTS public.market_shops (
  id text PRIMARY KEY,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  zone text NOT NULL,
  landmark text NOT NULL,
  location_note text NOT NULL DEFAULT '',
  buka_spot_id text,
  category text NOT NULL DEFAULT 'General',
  owner_name text NOT NULL DEFAULT '',
  bank_name text NOT NULL DEFAULT '',
  account_number text NOT NULL DEFAULT '',
  account_name text NOT NULL DEFAULT '',
  image_url text,
  rating numeric NOT NULL DEFAULT 5.0,
  verified boolean NOT NULL DEFAULT true,
  is_open boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.market_items (
  id text PRIMARY KEY,
  shop_id text NOT NULL REFERENCES public.market_shops(id) ON DELETE CASCADE,
  seller_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  price integer NOT NULL,
  category text NOT NULL DEFAULT 'General',
  zone text NOT NULL,
  landmark text NOT NULL,
  condition text NOT NULL DEFAULT 'New',
  in_stock boolean NOT NULL DEFAULT true,
  emoji text NOT NULL DEFAULT '🛍️',
  image_url text,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.market_orders (
  id text PRIMARY KEY,
  buyer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_email text,
  shop_id text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total integer NOT NULL,
  runner_fee integer NOT NULL DEFAULT 0,
  meetup_zone text NOT NULL,
  delivery_mode text NOT NULL DEFAULT 'pickup',
  pin text NOT NULL,
  status text NOT NULL DEFAULT 'escrow_held',
  paystack_reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.market_runner_jobs (
  id text PRIMARY KEY,
  order_id text NOT NULL,
  runner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  pickup_from text NOT NULL,
  dropoff_to text NOT NULL,
  fee integer NOT NULL DEFAULT 500,
  item_summary text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.market_shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_runner_jobs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_shops' AND policyname='market_shops_read') THEN
    CREATE POLICY market_shops_read ON public.market_shops FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_shops' AND policyname='market_shops_insert') THEN
    CREATE POLICY market_shops_insert ON public.market_shops FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid() OR owner_id IS NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_shops' AND policyname='market_shops_update') THEN
    CREATE POLICY market_shops_update ON public.market_shops FOR UPDATE TO authenticated USING (owner_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_items' AND policyname='market_items_read') THEN
    CREATE POLICY market_items_read ON public.market_items FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_items' AND policyname='market_items_insert') THEN
    CREATE POLICY market_items_insert ON public.market_items FOR INSERT TO authenticated WITH CHECK (seller_id = auth.uid() OR seller_id IS NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_items' AND policyname='market_items_update') THEN
    CREATE POLICY market_items_update ON public.market_items FOR UPDATE TO authenticated USING (seller_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_orders' AND policyname='market_orders_read') THEN
    CREATE POLICY market_orders_read ON public.market_orders FOR SELECT TO authenticated USING (
      buyer_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.market_shops s WHERE s.id = market_orders.shop_id AND s.owner_id = auth.uid())
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_orders' AND policyname='market_orders_insert') THEN
    CREATE POLICY market_orders_insert ON public.market_orders FOR INSERT TO authenticated WITH CHECK (buyer_id = auth.uid() OR buyer_id IS NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_orders' AND policyname='market_orders_update') THEN
    CREATE POLICY market_orders_update ON public.market_orders FOR UPDATE TO authenticated USING (
      buyer_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.market_shops s WHERE s.id = market_orders.shop_id AND s.owner_id = auth.uid())
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_runner_jobs' AND policyname='market_runner_jobs_read') THEN
    CREATE POLICY market_runner_jobs_read ON public.market_runner_jobs FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_runner_jobs' AND policyname='market_runner_jobs_insert') THEN
    CREATE POLICY market_runner_jobs_insert ON public.market_runner_jobs FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_runner_jobs' AND policyname='market_runner_jobs_update') THEN
    CREATE POLICY market_runner_jobs_update ON public.market_runner_jobs FOR UPDATE TO authenticated USING (runner_id IS NULL OR runner_id = auth.uid());
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('market-media', 'market-media', true)
ON CONFLICT (id) DO NOTHING;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='market_media_read') THEN
    CREATE POLICY market_media_read ON storage.objects FOR SELECT USING (bucket_id = 'market-media');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='market_media_upload') THEN
    CREATE POLICY market_media_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'market-media');
  END IF;
END $$;
