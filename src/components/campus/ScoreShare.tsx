import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

/** Draws a shareable score card and opens the phone share sheet (falls back to WhatsApp text + image download). */
export function ScoreShare({ course, percent, letter }: { course: string; percent: number; letter: string }) {
  const text = `I just scored ${percent}% (${letter}) on my ${course} mock exam on My Campulse. Can you beat my score? https://mycampulse.app/practice`;
  const share = async () => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
    const x = c.getContext('2d')!;
    const css = getComputedStyle(document.documentElement);
    const col = (v: string, f: string) => css.getPropertyValue(v).trim() || f;
    x.fillStyle = col('--primary', '#0f5132'); x.fillRect(0, 0, 1080, 1080);
    x.fillStyle = col('--primary-foreground', '#ffffff'); x.textAlign = 'center';
    x.font = 'bold 56px sans-serif'; x.fillText('MY CAMPULSE MOCK EXAM', 540, 200);
    x.font = 'bold 90px sans-serif'; x.fillText(course, 540, 380);
    x.font = 'bold 260px sans-serif'; x.fillText(`${percent}%`, 540, 680);
    x.font = 'bold 80px sans-serif'; x.fillText(`Grade ${letter}`, 540, 820);
    x.font = '44px sans-serif'; x.fillText('Can you beat my score? mycampulse.app', 540, 960);
    const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png'));
    const file = blob ? new File([blob], 'campulse-score.png', { type: 'image/png' }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
    } catch { return; }
    if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'campulse-score.png'; a.click(); }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    toast('Score card saved — add it to your WhatsApp status.');
  };
  return <Button variant="outline" onClick={() => void share()}>Share on WhatsApp</Button>;
}
