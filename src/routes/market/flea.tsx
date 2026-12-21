import { useState } from 'react';
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { MarketImagePicker } from '@/components/market/MarketImagePicker';
import { useStudent } from '@/components/campus/AuthProvider';
import { CAMPUS_LANDMARKS, formatNaira } from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/flea')({
  head: () =>
    pageHead(
      'Student Flea Market — Campulse Market',
      'Pre-loved items and student services across OAU. Hand over safely at a Campus Safe Meetup Zone.',
    ),
  component: FleaMarketPage,
});

function FleaMarketPage() {
  const { user } = useStudent();
  const navigate = useNavigate();
  const { items, shops, activeGlobalPromo, addToCart, addMarketItem } = useMarket();

  function effectivePrice(price: number): number {
    if (!activeGlobalPromo) return price;
    return Math.max(0, Math.round(price * (1 - activeGlobalPromo.discountPct / 100)));
  }

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [landmark, setLandmark] = useState('Hezekiah Oluwasanmi Library');
  const [category, setCategory] = useState('Textbooks');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [showForm, setShowForm] = useState(false);

  const fleaItems = items.filter((item) => item.zone === 'flea');

  function handlePostFlea(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!title.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error('Enter an item title and valid price in Naira.');
      return;
    }

    addMarketItem({
      shopId: 'shop-campus-flea',
      title: title.trim(),
      description:
        description.trim() || `Pre-loved ${category.toLowerCase()} for safe campus handover.`,
      price: numericPrice,
      category,
      zone: 'flea',
      landmark,
      condition: category === 'Services' ? 'Service' : 'Pre-loved',
      inStock: true,
      emoji: category === 'Textbooks' ? '📘' : category === 'Gadgets' ? '📱' : '🎒',
      imageUrl,
      tags: [category.toLowerCase(), landmark.toLowerCase(), 'flea'],
    });

    setTitle('');
    setPrice('');
    setDescription('');
    setImageUrl(undefined);
    setShowForm(false);
    toast.success('Listed in Student Flea Market!');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Student Flea Market 🎒</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pre-loved items and student services. Always hand over at a{' '}
            <Link to="/market/safe-zones" className="font-bold text-secondary hover:underline">
              Safe Meetup Zone
            </Link>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              toast.info('Sign in to list an item on the Student Flea Market.');
              void navigate({ to: '/market/join' });
              return;
            }
            setShowForm((v) => !v);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-secondary px-4 py-2.5 text-xs font-bold text-secondary-foreground transition hover:opacity-90"
        >
          <Plus className="size-4" />
          {showForm ? 'Close form' : 'Sell pre-loved item'}
        </button>
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4 text-secondary" />
            Sign in to snap and sell your used textbooks, appliances or gadgets.
          </span>
          <Link to="/market/join" className="font-bold text-secondary hover:underline">
            Sign in →
          </Link>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handlePostFlea}
          className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2"
        >
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-bold">Item or service title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. CHM 101 Past Questions + Lab Coat (Size M)"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold">Price (₦)</label>
            <input
              required
              type="number"
              min={100}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="4500"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="Textbooks">Textbooks</option>
              <option value="Gadgets">Gadgets</option>
              <option value="Hostel Essentials">Hostel Essentials</option>
              <option value="Services">Student Services</option>
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-bold">Preferred Meetup Landmark</label>
            <select
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              {CAMPUS_LANDMARKS.map((lm) => (
                <option key={lm.id} value={lm.name}>
                  {lm.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-bold">Condition / details</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe condition, flaws, or handover availability..."
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <MarketImagePicker
              label="Item photo (take photo, upload from gallery, or pick preset)"
              value={imageUrl}
              onChange={setImageUrl}
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-xl bg-secondary px-5 py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
            >
              Publish to Flea Market
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fleaItems.map((item) => {
          const shop = shops.find((s) => s.id === item.shopId);
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="size-14 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-2xl">
                      {item.emoji}
                    </span>
                  )}
                  <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-bold text-secondary">
                    {item.condition ?? 'Pre-loved'}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug">{item.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                <p className="mt-2 text-[11px] font-semibold text-muted-foreground">
                  Meetup: {item.landmark} · {shop?.name}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <div>
                  <span className="font-display text-base font-extrabold">
                    {formatNaira(effectivePrice(item.price))}
                  </span>
                  {activeGlobalPromo && (
                    <span className="ml-1.5 text-xs text-muted-foreground line-through">
                      {formatNaira(item.price)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(item.id);
                    toast.success(`Added ${item.title} to cart.`);
                  }}
                  className="rounded-xl bg-secondary px-3.5 py-2 text-xs font-bold text-secondary-foreground hover:opacity-90"
                >
                  Buy with Escrow
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
