export const BELL_SOUND_KEY = 'campulse-bell-sound';
export const bellTones = [
  { id: 'clock', name: 'Campus Clock Melody', duration: 5 },
  { id: 'marimba', name: 'Upbeat Marimba Tune', duration: 5 },
  { id: 'urgent', name: 'Urgent Wake-Up Bell', duration: 4 },
  { id: 'gentle', name: 'Library Gentle Chime', duration: 2 },
] as const;
export type BellTone = typeof bellTones[number]['id'];
export type BellPreference = { tone: BellTone; boost: boolean };

export function parseBellPreference(raw: string | null): BellPreference {
  try {
    const value = JSON.parse(raw ?? '{}');
    return {
      tone: bellTones.some(t => t.id === value?.tone) ? value.tone : 'clock',
      boost: value?.boost === true,
    };
  } catch { return { tone: 'clock', boost: false }; }
}

export function readBellPreference(): BellPreference {
  try { return parseBellPreference(localStorage.getItem(BELL_SOUND_KEY)); }
  catch { return parseBellPreference(null); }
}

/** Pure score shared by playback and duration checks. */
export function bellScore(tone: BellTone) {
  const frequencies = tone === 'clock' ? [659, 523, 587, 392, 392, 587, 659, 523]
    : tone === 'marimba' ? [523, 659, 784, 1047, 784, 659, 784, 1047]
    : tone === 'urgent' ? [1047, 1319, 1047, 1319, 1047, 1319, 1047, 1319]
    : [523, 659];
  const duration = bellTones.find(t => t.id === tone)?.duration ?? 5;
  const spacing = (duration - (tone === 'gentle' ? 1.3 : 0.8)) / (frequencies.length - 1);
  return frequencies.map((frequency, i) => ({ frequency, start: i * spacing, end: Math.min(i * spacing + (tone === 'gentle' ? 1.3 : 0.8), duration) }));
}

let context: AudioContext | null = null;
let cancel: (() => void) | undefined;
export function stopBell() { cancel?.(); }

/** Browser-event-only playback: one melody at a time, no downloads or microphone access. */
export async function playBell(preference = readBellPreference()): Promise<boolean> {
  stopBell();
  try {
    context ??= new AudioContext();
    const audio = context;
    await audio.resume();
    if (audio.state !== 'running') return false;
    stopBell();
    const master = audio.createGain();
    const compressor = audio.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    master.gain.value = (preference.tone === 'gentle' ? 0.22 : 0.65) * (preference.boost ? 1.5 : 1);
    master.connect(compressor).connect(audio.destination);
    const oscillators: OscillatorNode[] = [];
    const gains: GainNode[] = [];
    const start = audio.currentTime + 0.03;
    for (const note of bellScore(preference.tone)) {
      for (const [harmonic, volume] of [[1, 0.65], [2, 0.18], [3, 0.06]] as const) {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = note.frequency * harmonic;
        const t = start + note.start;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(volume, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + note.end);
        oscillator.connect(gain).connect(master);
        oscillator.start(t);
        oscillator.stop(start + note.end);
        oscillators.push(oscillator);
        gains.push(gain);
      }
    }
    return await new Promise<boolean>(resolve => {
      const cleanup = () => {
        for (const oscillator of oscillators) { oscillator.onended = null; try { oscillator.stop(); } catch { /* already stopped */ } oscillator.disconnect(); }
        gains.forEach(gain => gain.disconnect());
        master.disconnect(); compressor.disconnect();
        if (cancel === cleanup) cancel = undefined;
        resolve(true);
      };
      cancel = cleanup;
      const last = oscillators.at(-1);
      if (last) last.onended = cleanup; else cleanup();
    });
  } catch { return false; }
}