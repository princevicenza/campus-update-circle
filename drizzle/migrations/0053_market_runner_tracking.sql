-- Add live GPS & checkpoint tracking columns for Campus Runners
ALTER TABLE public.market_runner_jobs
  ADD COLUMN IF NOT EXISTS runner_lat double precision,
  ADD COLUMN IF NOT EXISTS runner_lng double precision,
  ADD COLUMN IF NOT EXISTS runner_checkpoint text,
  ADD COLUMN IF NOT EXISTS runner_updated_at timestamptz;

-- Ensure Realtime broadcasts inserts & updates for orders and runner jobs
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'market_orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.market_orders;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'market_runner_jobs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.market_runner_jobs;
  END IF;
END $$;
