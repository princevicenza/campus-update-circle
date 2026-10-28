CREATE TABLE public.ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL,
  email text NOT NULL,
  headline text NOT NULL,
  body text NOT NULL,
  image_url text NOT NULL DEFAULT '',
  link_url text NOT NULL DEFAULT '',
  placement text NOT NULL CHECK (placement IN ('top','bottom')),
  weeks integer NOT NULL CHECK (weeks BETWEEN 1 AND 12),
  amount integer NOT NULL,
  currency text NOT NULL DEFAULT 'NGN',
  reference text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','expired','rejected')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.ads TO anon;
GRANT SELECT, INSERT ON public.ads TO authenticated;
GRANT ALL ON public.ads TO service_role;
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can request an ad" ON public.ads FOR INSERT TO anon, authenticated WITH CHECK (status = 'pending');
CREATE POLICY "Live ads are public" ON public.ads FOR SELECT TO anon, authenticated USING (status = 'active' AND starts_at <= now() AND ends_at > now());
CREATE POLICY "Anyone can upload ad creatives" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'ad-creatives');
CREATE POLICY "Ad creatives are public" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'ad-creatives');