import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { KeyRound, MonitorSmartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

export function liveDeviceToken() {
  try {
    let t = localStorage.getItem('campulse-device-token');
    if (!t) { t = crypto.randomUUID(); localStorage.setItem('campulse-device-token', t); }
    return t;
  } catch { return 'nostorage-' + Math.random().toString(36).slice(2); }
}

export function liveDeviceLabel() {
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'device';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR|Opera/.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${br} on ${os}`;
}

type Beat = { state: 'none' | 'active' | 'blocked'; transfer_label?: string | null; device_label?: string; pending?: boolean };

/** Keeps this device registered as the one in class and credits time only while it is the active device. */
export function useLiveDevice(sessionId: string, hasAttendance: boolean, onChange: () => void) {
  const [token, setToken] = useState('');
  const [beat, setBeat] = useState<Beat | null>(null);
  useEffect(() => { setToken(liveDeviceToken()); }, []);
  const ping = useCallback(async () => {
    if (!token) return;
    const { data, error } = await supabase.rpc('live_attendance_heartbeat', { _session_id: sessionId, _token: token, _label: liveDeviceLabel() });
    if (error) { console.error('Attendance heartbeat failed', error.message); return; }
    const next = data as unknown as Beat;
    setBeat((prev) => { if (prev?.state === 'blocked' && next.state === 'active') { toast.success('This device is now the one in class.'); onChange(); } if (prev?.state === 'active' && next.state === 'blocked') toast.error('Your class moved to another device.'); return next; });
  }, [sessionId, token, onChange]);
  useEffect(() => {
    if (!hasAttendance || !token) return;
    void ping();
    const t = window.setInterval(() => void ping(), 20_000);
    return () => window.clearInterval(t);
  }, [hasAttendance, token, ping]);
  return { token, beat, ping };
}

export function DeviceTransferPanel({ sessionId, token, beat, ping }: { sessionId: string; token: string; beat: Beat | null; ping: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  if (!beat) return null;
  if (beat.state === 'active' && beat.transfer_label) return <div className="mt-3 rounded-md border border-primary/40 bg-primary/5 p-3 text-sm">
    <p className="flex items-center gap-2 font-semibold"><MonitorSmartphone className="size-4 text-primary" />{beat.transfer_label} wants to continue this class on your account.</p>
    <p className="mt-1 text-muted-foreground">If you allow it, this device leaves the class and your minutes carry over. If this isn't you, deny it and change your password.</p>
    <div className="mt-2 flex gap-2">
      <Button size="sm" disabled={busy} onClick={async () => { setBusy(true); const { error } = await supabase.rpc('respond_live_device_transfer', { _session_id: sessionId, _token: token, _grant: true }); setBusy(false); if (error) toast.error(error.message); else { toast.success('Class moved to the other device.'); await ping(); } }}>Allow and leave</Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={async () => { setBusy(true); const { error } = await supabase.rpc('respond_live_device_transfer', { _session_id: sessionId, _token: token, _grant: false }); setBusy(false); if (error) toast.error(error.message); else { toast.success('Request denied.'); await ping(); } }}>Deny</Button>
    </div>
  </div>;
  if (beat.state === 'blocked') return <div className="mt-3 rounded-md border border-destructive/40 p-3 text-sm">
    <p className="flex items-center gap-2 font-semibold text-destructive"><MonitorSmartphone className="size-4" />Your account is in this class on {beat.device_label || 'another device'}.</p>
    <p className="mt-1 text-muted-foreground">{beat.pending ? 'Waiting for that device to allow the switch… If it is off or out of battery, this device takes over automatically after about 3 minutes.' : 'Ask that device to hand the class over to this one. Time on this device is not counted until it does.'}</p>
    {!beat.pending && <Button size="sm" className="mt-2" disabled={busy} onClick={async () => { setBusy(true); const { error } = await supabase.rpc('request_live_device_transfer', { _session_id: sessionId, _token: token, _label: liveDeviceLabel() }); setBusy(false); if (error) toast.error(error.message); else { toast.success('Request sent to your other device.'); await ping(); } }}>Request to switch here</Button>}
  </div>;
  return null;
}

export function StudentPinPrompt({ sessionId, token, round, expiresAt, verifiedRound, onDone }: { sessionId: string; token: string; round: string | null; expiresAt: string | null; verifiedRound: string | null; onDone: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  if (!round || !expiresAt) return null;
  const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  if (left <= 0) return null;
  if (verifiedRound === round) return <p className="mt-3 flex items-center gap-2 rounded-md bg-primary/10 p-3 text-sm font-semibold text-primary"><KeyRound className="size-4" />Class code confirmed.</p>;
  return <form className="mt-3 rounded-md border-2 border-primary p-4" onSubmit={async (e) => {
    e.preventDefault(); const form = e.currentTarget; const pin = String(new FormData(form).get('pin') || ''); setBusy(true);
    const { data, error } = await supabase.rpc('submit_live_pin', { _session_id: sessionId, _token: token, _pin: pin });
    setBusy(false);
    if (error) toast.error(error.message); else if (data) { toast.success('Code correct — presence confirmed!'); onDone(); } else { toast.error('Wrong code. Listen to your lecturer and try again.'); form.reset(); }
  }}>
    <p className="flex items-center gap-2 font-semibold"><KeyRound className="size-4 text-primary" />Enter the class code your lecturer just gave</p>
    <p className="mt-1 font-mono text-sm tabular-nums text-muted-foreground">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left · 5 tries</p>
    <div className="mt-2 flex gap-2"><input name="pin" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required autoComplete="off" className="field w-32 text-center font-mono text-xl tracking-widest" placeholder="0000" /><Button disabled={busy}>{busy ? 'Checking…' : 'Confirm'}</Button></div>
  </form>;
}

export function LecturerPinPanel({ sessionId, rounds, joined, verified, onChange }: { sessionId: string; rounds: number; joined: number; verified: number; onChange: () => void }) {
  const [pin, setPin] = useState<{ pin: string; expires_at: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  useEffect(() => { void supabase.rpc('current_live_pin', { _session_id: sessionId }).then(({ data }) => setPin((data as unknown as { pin: string; expires_at: string } | null) ?? null)); }, [sessionId]);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  const left = pin ? Math.max(0, Math.floor((new Date(pin.expires_at).getTime() - now) / 1000)) : 0;
  const send = async (secs: number) => {
    setBusy(true);
    const { data, error } = await supabase.rpc('start_live_pin', { _session_id: sessionId, _seconds: secs });
    setBusy(false);
    if (error) toast.error(error.message); else { setPin(data as unknown as { pin: string; expires_at: string }); onChange(); }
  };
  return <div className="mt-4 rounded-lg border border-border p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="flex items-center gap-2 font-semibold"><KeyRound className="size-4 text-primary" />Surprise class code</p><p className="text-xs text-muted-foreground">{rounds} sent this class</p></div>
    {left > 0 && pin ? <div className="mt-3 text-center"><p className="font-mono text-6xl font-bold tracking-[0.3em] text-primary">{pin.pin}</p><p className="mt-2 font-mono text-sm tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left · {verified} of {joined} confirmed</p><p className="mt-1 text-xs text-muted-foreground">Read it out or show it on your slide.</p></div>
      : <p className="mt-2 text-sm text-muted-foreground">Send a 4‑digit code at any moment. Only students following the class can enter it in time.</p>}
    <div className="mt-3 flex flex-wrap gap-2">{[60, 90, 120].map((s) => <Button key={s} size="sm" variant={left > 0 ? 'outline' : 'default'} disabled={busy} onClick={() => void send(s)}>{left > 0 ? 'New code' : 'Send code'} · {s < 120 ? `${s}s` : '2 min'}</Button>)}</div>
  </div>;
}
