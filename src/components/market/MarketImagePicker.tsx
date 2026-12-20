import { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { PRESET_MARKET_IMAGES } from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';

export function MarketImagePicker({
  value,
  onChange,
  label = 'Photo (optional)',
}: {
  value?: string;
  onChange: (url: string | undefined) => void;
  label?: string;
}) {
  const { uploadMarketImage } = useMarket();
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Please pick an image smaller than 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const url = await uploadMarketImage(file);
      onChange(url);
      toast.success('Photo attached!');
    } catch {
      toast.error('Could not upload photo. Try another image.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive"
          >
            <X className="size-3" />
            Remove photo
          </button>
        )}
      </div>

      {value && (
        <div className="relative h-32 w-full overflow-hidden rounded-xl border border-border bg-muted">
          <img src={value} alt="Selected preview" className="h-full w-full object-cover" />
        </div>
      )}

      {/* Camera & Gallery buttons */}
      <div className="grid grid-cols-2 gap-2">
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleFile(e)}
          className="hidden"
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFile(e)}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => cameraRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold transition hover:bg-muted disabled:opacity-60"
        >
          {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5 text-secondary" />}
          Take Photo
        </button>

        <button
          type="button"
          disabled={uploading}
          onClick={() => galleryRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold transition hover:bg-muted disabled:opacity-60"
        >
          {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5 text-secondary" />}
          From Gallery
        </button>
      </div>

      {/* On-ground campus presets */}
      <div>
        <p className="mb-1.5 text-[11px] font-semibold text-muted-foreground">
          Or pick from our on-ground campus pictures:
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {PRESET_MARKET_IMAGES.map((preset) => {
            const active = value === preset.url;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.url)}
                title={preset.label}
                className={`overflow-hidden rounded-lg border transition ${
                  active
                    ? 'border-secondary ring-2 ring-secondary'
                    : 'border-border hover:border-secondary/60'
                }`}
              >
                <img src={preset.url} alt={preset.label} className="h-11 w-full object-cover" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
