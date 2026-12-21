-- Site-wide promo codes managed by Campulse Market admins
CREATE TABLE IF NOT EXISTS public.market_global_promos (
  code text PRIMARY KEY,
  discount_pct integer NOT NULL CHECK (discount_pct >= 1 AND discount_pct <= 50),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.market_global_promos ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_global_promos' AND policyname='market_global_promos_read') THEN
    CREATE POLICY market_global_promos_read ON public.market_global_promos FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='market_global_promos' AND policyname='market_global_promos_write') THEN
    CREATE POLICY market_global_promos_write ON public.market_global_promos FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

INSERT INTO public.market_global_promos (code, discount_pct, active)
VALUES ('CAMPULSE5', 5, true)
ON CONFLICT (code) DO NOTHING;
