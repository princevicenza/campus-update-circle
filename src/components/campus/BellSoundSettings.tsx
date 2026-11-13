import { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { BELL_SOUND_KEY, bellTones, parseBellPreference, readBellPreference, playBell, stopBell, type BellPreference, type BellTone } from '@/lib/campus/bell-sounds';

export function BellSoundSettings() {
  const [preference, setPreference] = useState(() => parseBellPreference(null));
  const [playing, setPlaying] = useState(false);
  const previewId = useRef(0);
  useEffect(() => {
    const sync = () => setPreference(readBellPreference());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(BELL_SOUND_KEY, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(BELL_SOUND_KEY, sync);
      if (previewId.current) stopBell();
    };
  }, []);
  const update = (value: BellPreference) => {
    stopBell(); setPlaying(false);
    setPreference(value);
    try { localStorage.setItem(BELL_SOUND_KEY, JSON.stringify(value)); window.dispatchEvent(new Event(BELL_SOUND_KEY)); }
    catch { toast.error('Your browser could not save this sound choice.'); }
  };
  const preview = async () => {
    if (playing) { stopBell(); setPlaying(false); return; }
    const id = ++previewId.current;
    setPlaying(true);
    const played = await playBell(preference);
    if (previewId.current === id) setPlaying(false);
    if (!played) toast.error('Sound is unavailable. Check your browser sound permissions.');
  };
  return (
    <div className="mt-3 space-y-3">
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1 text-xs font-semibold">Bell tone
          <select className="field mt-2" value={preference.tone} onChange={e => update({ ...preference, tone: e.target.value as BellTone })}>
            {bellTones.map(tone => <option key={tone.id} value={tone.id}>{tone.name} · {tone.duration}s</option>)}
          </select>
        </label>
        <Button type="button" size="icon" variant="outline" aria-label={playing ? 'Stop sound preview' : 'Preview bell tone'} title={playing ? 'Stop sound preview' : 'Preview bell tone'} onClick={() => void preview()}>
          {playing ? <Square className="size-4" /> : <Play className="size-4" />}
        </Button>
      </div>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" checked={preference.boost} onChange={e => update({ ...preference, boost: e.target.checked })} />
        <Volume2 className="size-4" /> Louder volume (boost)
      </label>
    </div>
  );
}