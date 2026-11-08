import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from '@/components/campus/AuthProvider';
import { dueAlerts, myEntries, timeLabel, type TimetableEntry } from '@/lib/campus/timetable';

const BELL_KEY = 'campulse-class-bells';

/** Loads everything the signed-in student follows (class, personal, room/circle). */
export function useMyTimetable() {
  const { user } = useStudent();
  return useQuery({
    queryKey: ['timetable', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const [profile, entries, hidden, members, owned] = await Promise.all([
        supabase.from('profiles').select('department,level,faculty').eq('id', uid).maybeSingle(),
        supabase.from('timetable_entries').select('*'),
        supabase.from('timetable_hidden').select('entry_id').eq('user_id', uid),
        supabase.from('room_members').select('room_id,status').eq('user_id', uid),
        supabase.from('rooms').select('id,name,kind').eq('owner_id', uid),
      ]);
      const me = { id: uid, department: profile.data?.department ?? '', level: profile.data?.level ?? '', faculty: profile.data?.faculty ?? '' };
      const roomIds = new Set<string>([
        ...(members.data ?? []).filter((m) => m.status !== 'pending').map((m) => m.room_id),
        ...(owned.data ?? []).map((r) => r.id),
      ]);
      const all = (entries.data ?? []) as TimetableEntry[];
      const hiddenSet = new Set((hidden.data ?? []).map((h) => h.entry_id));
      const { data: rooms } = roomIds.size
        ? await supabase.from('rooms').select('id,name,kind,owner_id').in('id', [...roomIds])
        : { data: [] as { id: string; name: string; kind: string; owner_id: string }[] };
      return {
        me,
        all,
        hidden: hiddenSet,
        rooms: rooms ?? [],
        mine: myEntries(all, me, hiddenSet, roomIds),
      };
    },
  });
}

let ctx: AudioContext | null = null;
/** Short synthesized bell — no file download, works on slow data. */
export function ringBell(times = 1) {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    for (let i = 0; i < times; i++) {
      const t = ctx.currentTime + i * 0.6;
      for (const [freq, gain] of [[880, 0.35], [1320, 0.15], [2200, 0.06]] as const) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = freq;
        g.gain.setValueAtTime(gain, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 1.5);
      }
    }
  } catch {
    /* audio unavailable */
  }
}

export function useBellSetting() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(localStorage.getItem(BELL_KEY) === 'on'), []);
  const update = async (v: boolean) => {
    localStorage.setItem(BELL_KEY, v ? 'on' : 'off');
    setOn(v);
    window.dispatchEvent(new Event(BELL_KEY));
    if (v) {
      ringBell(1);
      if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
    }
  };
  useEffect(() => {
    const h = () => setOn(localStorage.getItem(BELL_KEY) === 'on');
    window.addEventListener(BELL_KEY, h);
    return () => window.removeEventListener(BELL_KEY, h);
  }, []);
  return [on, update] as const;
}

/** Mounted once in the site layout; rings 30 minutes before and at the start of each class. */
export function ClassReminders() {
  const { data } = useMyTimetable();
  const [on] = useBellSetting();
  const prev = useRef(new Date());
  useEffect(() => {
    if (!on || !data) return;
    const tick = () => {
      const now = new Date();
      const alerts = dueAlerts(data.mine, prev.current, now);
      prev.current = now;
      for (const a of alerts) {
        if (localStorage.getItem('bell:' + a.key)) continue;
        localStorage.setItem('bell:' + a.key, '1');
        const e = a.entry;
        const where = e.mode === 'online' ? 'online' : e.venue || 'venue not set';
        const title = a.kind === 'hour' ? `${e.course_code} in 1 hour` : a.kind === 'soon' ? `${e.course_code} in 30 minutes` : `${e.course_code} is starting now`;
        const body = `${e.title ? e.title + ' · ' : ''}${where}${a.kind === 'soon' && e.mode !== 'online' ? ' — time to head over.' : ''}`;
        ringBell(a.kind === 'hour' ? 1 : a.kind === 'soon' ? 2 : 3);
        toast(title, { description: body, duration: 20000 });
        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification(title, { body, icon: '/favicon.png', tag: a.key }); } catch { /* ignore */ }
        }
      }
    };
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, [on, data]);
  return null;
}

export function BellToggle() {
  const [on, update] = useBellSetting();
  return (
    <label className="flex items-center gap-2 rounded-lg border border-border p-3 text-xs">
      <input type="checkbox" checked={on} onChange={(e) => void update(e.target.checked)} />
      <span><b>Class bell reminders</b> — a bell 30 minutes before and when each class starts. Keep this site open in a tab to hear it.</span>
    </label>
  );
}

export function EntryLine({ e, roomName }: { e: TimetableEntry; roomName?: string | undefined }) {
  return (
    <span>
      <b>{e.course_code}</b>{e.title && ` — ${e.title}`}
      <span className="block text-xs text-muted-foreground">
        {timeLabel(e.start_time)}–{timeLabel(e.end_time)} · {e.mode === 'online' ? <>Online{e.room_id && <> in <Link to="/lecture-room" search={{ room: e.room_id } as never} className="underline">{roomName || 'room'}</Link></>}</> : e.venue || 'Venue not set'}
        {e.note && ` · ${e.note}`}
      </span>
    </span>
  );
}
