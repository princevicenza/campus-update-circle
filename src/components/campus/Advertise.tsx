import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Megaphone, Send, ArrowUpRight, ImagePlus, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Shell } from '@/components/Shell';
import { PageIntro } from './Forms';
import { supabase } from '@/integrations/supabase/client';
import { initializeAdPayment, verifyAdPayment as verifyAdPaymentFn } from '@/lib/campus/ads.functions';
import { adPlacements, adPrice, naira, type AdPlacement } from '@/lib/campus/data';
import { toast } from 'sonner';

export type Ad = {
  id: string;
  business: string;
  headline: string;
  body: string;
  image_url: string;
  link_url: string;
  placement: string;
};

export function adImageSrc(imagePath: string) {
  if (imagePath.startsWith('https://') || imagePath.startsWith('/videos/') || imagePath.startsWith('/assets/')) return imagePath;
  return imagePath ? `/api/public/ad-creative/${imagePath}` : '';
}

export const isAdVideo = (path: string) => /\.(mp4|webm|mov|m4v)$/i.test(path);

export function SponsoredAd({ ad }: { ad: Ad }) {
  const video = isAdVideo(ad.image_url);
  const inner = (
    <>
      <p className="text-[10px] font-bold uppercase text-primary">Sponsored</p>
      <div className="mt-2 flex flex-wrap items-start gap-4 sm:flex-nowrap">
        {ad.image_url && isAdVideo(ad.image_url) ? (
          <video
            src={adImageSrc(ad.image_url)}
            aria-label={`Video advert for ${ad.business}`}
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            className="aspect-video w-40 shrink-0 rounded-md bg-muted object-cover sm:w-56"
          />
        ) : ad.image_url ? (
          <img
            src={adImageSrc(ad.image_url)}
            alt={`Advert for ${ad.business}`}
            width={160}
            height={160}
            loading="lazy"
            className="size-20 shrink-0 rounded-md object-cover sm:size-24"
          />
        ) : (
          <span className="flex size-20 shrink-0 items-center justify-center rounded-md bg-signal-soft text-primary sm:size-24">
            <Megaphone className="size-7" />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-base leading-snug sm:text-lg">{ad.headline}</h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{ad.body}</p>
          <p className="mt-2 text-[10px] font-semibold text-muted-foreground">{ad.business}</p>
        </div>
        {ad.link_url && <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground" />}
      </div>
    </>
  );
  const className = 'block rounded-lg border border-border bg-secondary/40 p-5';
  // Video controls must not sit inside a link: play/unmute should not navigate.
  if (video) return <div className={className}>{inner}{ad.link_url && <a href={ad.link_url} target={ad.link_url.startsWith('/')?undefined:'_blank'} rel="sponsored noopener" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">Visit {ad.business}<ArrowUpRight className="size-3" /></a>}</div>;
  return ad.link_url ? (
    <a href={ad.link_url} target={ad.link_url.startsWith('/')?undefined:'_blank'} rel="sponsored noopener" className={className}>
      {inner}
    </a>
  ) : (
    <div className={className}>{inner}</div>
  );
}

export function AdvertisePage() {
  const run = useServerFn(initializeAdPayment);
  const [placement, setPlacement] = useState<AdPlacement>('top');
  const [weeks, setWeeks] = useState(1);
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const total = adPrice(placement, weeks);
  return (
    <Shell>
      <div className="campus-container max-w-3xl">
        <PageIntro
          eyebrow="ADVERTISE"
          title="Reach the campus community."
          description="Create your advert, pay securely with Paystack, and it goes live on the campus feed straight away — no approval needed. Every advert is clearly labelled Sponsored."
        />
        <div className="mb-8 grid gap-3 sm:grid-cols-2">
          {(Object.keys(adPlacements) as AdPlacement[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlacement(p)}
              aria-pressed={placement === p}
              className={`rounded-md border p-4 text-left ${placement === p ? 'border-primary bg-signal-soft' : 'border-border'}`}
            >
              <h2 className="text-sm font-semibold">{adPlacements[p].label}</h2>
              <p className="mt-2 text-xs text-muted-foreground">{naira(adPlacements[p].weekly)} per week</p>
            </button>
          ))}
        </div>
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            try {
              let image_path = '';
              if (image) {
                const raw = image.name.split('.').pop()?.toLowerCase() || '';
                const ext = /^[a-z0-9]{2,5}$/.test(raw) ? raw : image.type.startsWith('video/') ? 'mp4' : 'jpg';
                const { data: auth } = await supabase.auth.getUser();
                if (!auth.user) throw new Error('Please sign in to upload an image for your advert.');
                image_path = `${auth.user.id}/${crypto.randomUUID()}.${ext}`;
                const { error: upError } = await supabase.storage.from('ad-creatives').upload(image_path, image, image.type ? { contentType: image.type } : {});
                if (upError) throw new Error('Could not upload your image. Try a smaller file (images max 5 MB, videos max 50 MB).');
              }
              const r = await run({
                data: {
                  business: String(f.get('business')),
                  email: String(f.get('email')),
                  headline: String(f.get('headline')),
                  body: String(f.get('body')),
                  image_path,
                  link_url: String(f.get('link_url') || ''),
                  placement,
                  weeks,
                  origin: window.location.origin,
                },
              });
              if ('error' in r) toast.error(r.error);
              else window.location.href = r.url;
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
            }
            setBusy(false);
          }}
        >
          <label className="block text-xs font-semibold">
            Business / organization
            <input className="field mt-2" name="business" required minLength={2} maxLength={120} placeholder="e.g. Ife Prints & Designs" />
          </label>
          <label className="block text-xs font-semibold">
            Your email (for the payment receipt)
            <input className="field mt-2" type="email" name="email" required maxLength={200} />
          </label>
          <label className="block text-xs font-semibold">
            Advert headline
            <input className="field mt-2" name="headline" required minLength={3} maxLength={120} placeholder="e.g. 20% off printing for OAU students" />
          </label>
          <label className="block text-xs font-semibold">
            Advert text
            <textarea className="field mt-2" name="body" required minLength={10} maxLength={500} rows={4} placeholder="What are you offering, where, and how do students get it?" />
          </label>
          <label className="block text-xs font-semibold">
            Link students can tap (optional, must start with https://)
            <input className="field mt-2" type="url" name="link_url" maxLength={500} placeholder="https://…" />
          </label>
          <div>
            <span className="text-xs font-semibold">Advert image or video (optional — images up to 5 MB, videos up to 50 MB)</span>
            <label className="mt-2 flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-border p-4 text-xs text-muted-foreground">
              <ImagePlus className="size-5 shrink-0 text-primary" />
              {image ? image.name : 'Choose an image or short video from your device'}
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  const isVid = !!file && file.type.startsWith('video/');
                  if (file && file.size > (isVid ? 50 : 5) * 1024 * 1024) {
                    toast.error(isVid ? 'Video is too large. Maximum size is 50 MB.' : 'Image is too large. Maximum size is 5 MB.');
                    e.target.value = '';
                    return;
                  }
                  setImage(file);
                }}
              />
            </label>
          </div>
          <label className="block text-xs font-semibold">
            How long should it run?
            <select className="field mt-2" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
              {[1, 2, 3, 4, 6, 8, 12].map((w) => (
                <option key={w} value={w}>
                  {w} {w === 1 ? 'week' : 'weeks'}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-secondary/40 p-4">
            <div>
              <p className="text-[10px] font-bold uppercase text-primary">Total</p>
              <p className="mt-1 text-2xl font-bold">{naira(total)}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {adPlacements[placement].label} · {weeks} {weeks === 1 ? 'week' : 'weeks'}
              </p>
            </div>
            <Button disabled={busy} size="lg">
              <Send /> {busy ? 'Starting payment…' : 'Pay with Paystack'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Your advert appears on the feed as soon as payment succeeds and stays live for the time you paid for. Adverts must follow our community
            guidelines — no scams, hate, or misleading claims. Paid content is always labelled Sponsored.
          </p>
        </form>
      </div>
    </Shell>
  );
}

export function AdvertiseCallback({ reference }: { reference: string }) {
  const verify = useServerFn(verifyAdPaymentFn);
  const [state, setState] = useState<'checking' | 'ok' | 'error'>('checking');
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!reference) {
      setState('error');
      setMessage('No payment reference found. If you paid, contact us with your receipt.');
      return;
    }
    void verify({ data: { reference } })
      .then((r) => {
        if ('error' in r) {
          setState('error');
          setMessage(r.error);
        } else setState('ok');
      })
      .catch(() => {
        setState('error');
        setMessage('Could not confirm your payment. If money left your account, contact us with your reference.');
      });
  }, [reference, verify]);
  return (
    <Shell>
      <div className="campus-container max-w-2xl py-16 text-center">
        {state === 'checking' && (
          <>
            <Megaphone className="mx-auto size-10 animate-pulse text-primary" />
            <h1 className="mt-4 text-2xl">Confirming your payment…</h1>
          </>
        )}
        {state === 'ok' && (
          <>
            <CheckCircle2 className="mx-auto size-10 text-success" />
            <h1 className="mt-4 text-2xl">Your advert is live.</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Payment confirmed. Your advert now appears on the campus feed, labelled Sponsored, for the duration you paid for.
            </p>
            <Button asChild className="mt-6">
              <a href="/">See the campus feed</a>
            </Button>
          </>
        )}
        {state === 'error' && (
          <>
            <Megaphone className="mx-auto size-10 text-destructive" />
            <h1 className="mt-4 text-2xl">We couldn’t confirm your payment.</h1>
            <p className="mt-3 text-sm text-muted-foreground">{message}</p>
            <Button asChild variant="outline" className="mt-6">
              <a href="/contact">Contact us</a>
            </Button>
          </>
        )}
      </div>
    </Shell>
  );
}

