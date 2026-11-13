import type { Tables } from '@/integrations/supabase/types';
import { noticeForStudent } from '@/lib/campus/timetable';

export type LiveSessionStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';
export type LiveSession = Omit<Tables<'live_sessions'>, 'status'> & { status: LiveSessionStatus };
export type LiveSessionQuestion = Tables<'live_session_questions'>;
export type LiveSessionAttendance = Tables<'live_session_attendance'>;

const transitions: Record<LiveSessionStatus, LiveSessionStatus[]> = {
  scheduled: ['scheduled', 'live', 'cancelled'],
  live: ['live', 'ended'],
  ended: ['ended'],
  cancelled: ['cancelled'],
};

/** Mirrors the database lifecycle so the interface never offers an invalid transition. */
export function canTransitionLiveSession(from: LiveSessionStatus, to: LiveSessionStatus) {
  return transitions[from].includes(to);
}

/** Students see sessions aimed at their department/level or naming a course on their timetable. */
export function liveSessionForStudent(
  session: Pick<LiveSession, 'course_code' | 'department' | 'level' | 'extra_departments'>,
  me: { department: string; level: string },
  myCourses: Set<string>,
) {
  return noticeForStudent(session, me, myCourses);
}

export function canAttendLiveSession(session: Pick<LiveSession, 'status' | 'attendance_enabled'>) {
  return session.status === 'live' && session.attendance_enabled;
}

export function liveSessionStatusLabel(status: LiveSessionStatus) {
  return status === 'live' ? 'Live now' : status === 'scheduled' ? 'Scheduled' : status === 'ended' ? 'Ended' : 'Cancelled';
}

export function formatLiveSessionDate(value: string) {
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function toDateTimeLocal(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function liveElapsedLabel(startedAt: string | null, now: Date, endedAt?: string | null) {
  if (!startedAt) return '00:00:00';
  const seconds = Math.max(0, Math.floor(((endedAt ? new Date(endedAt) : now).getTime() - new Date(startedAt).getTime()) / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

export type AttendanceStatus = 'present' | 'late' | 'incomplete' | 'late_incomplete' | 'excused' | 'absent';
export type AttendanceOverride = '' | 'present' | 'late' | 'excused' | 'absent';
export type AttendanceRules = { attendance_min_minutes: number; attendance_late_after_minutes: number; attendance_late_policy: string };

/** Grades one attendance record against the lecturer's rules (0 = rule off). */
export function attendanceStatus(rules: AttendanceRules, record: { joined_after_minutes: number; active_seconds: number; override_status?: string | null }): AttendanceStatus {
  // A lecturer's manual decision always wins over the automatic grading.
  const o = record.override_status;
  if (o === 'present' || o === 'late' || o === 'excused' || o === 'absent') return o;
  const late = rules.attendance_late_after_minutes > 0 && record.joined_after_minutes >= rules.attendance_late_after_minutes;
  const short = rules.attendance_min_minutes > 0 && Math.floor(record.active_seconds / 60) < rules.attendance_min_minutes;
  return late && short ? 'late_incomplete' : late ? 'late' : short ? 'incomplete' : 'present';
}

export function attendanceStatusLabel(status: AttendanceStatus) {
  return status === 'present' ? 'Present' : status === 'late' ? 'Late' : status === 'incomplete' ? 'Left early' : status === 'excused' ? 'Excused' : status === 'absent' ? 'Marked absent' : 'Late & left early';
}

export const attendanceOverrideOptions: { value: AttendanceOverride; label: string }[] = [
  { value: '', label: 'Automatic (follow class rules)' },
  { value: 'present', label: 'Mark present' },
  { value: 'late', label: 'Mark late' },
  { value: 'excused', label: 'Excused (e.g. network problem)' },
  { value: 'absent', label: 'Mark absent' },
];

/** True when a strict late lock has closed sign-in. */
export function attendanceLocked(rules: AttendanceRules, startedAt: string | null, now: Date) {
  if (!startedAt || rules.attendance_late_policy !== 'lock' || rules.attendance_late_after_minutes <= 0) return false;
  return (now.getTime() - new Date(startedAt).getTime()) / 60000 >= rules.attendance_late_after_minutes;
}

export type StreamProvider = 'youtube' | 'jitsi' | 'cloudflare';
export const streamProviders: { value: StreamProvider; label: string; note: string }[] = [
  { value: 'youtube', label: 'YouTube Live (free)', note: 'Go live on YouTube Studio as Unlisted, then paste the link here.' },
  { value: 'jitsi', label: 'Jitsi room (free, interactive)', note: 'Hosted by public Jitsi Meet. The host may need to sign in to Jitsi; recording is not automatic.' },
  { value: 'cloudflare', label: 'Cloudflare Stream (premium)', note: 'Paid plan. Paste the Stream video ID or player link.' },
];

export function normalizeStreamProvider(value: string | null | undefined): StreamProvider {
  return value === 'jitsi' || value === 'cloudflare' ? value : 'youtube';
}

/** Extracts the 11-character YouTube video ID from watch, short, live, shorts and embed links. */
export function parseYouTubeId(url: string): string | null {
  const v = url.trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  try {
    const parsed = new URL(v);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    const youtubeHosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'];
    let id: string | null = null;
    if (host === 'youtu.be') id = parsed.pathname.split('/')[1] ?? null;
    else if (youtubeHosts.includes(host)) {
      if (parsed.pathname === '/watch') id = parsed.searchParams.get('v');
      else if (/^\/(live|embed|shorts)\//.test(parsed.pathname)) id = parsed.pathname.split('/')[2] ?? null;
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

/** Only YouTube has a replay fallback; a Jitsi meeting link is never a recording. */
export function liveReplaySource(session: { stream_provider: string; playback_url: string; recording_url: string }): { provider: StreamProvider; link: string } | null {
  const link = session.recording_url || (normalizeStreamProvider(session.stream_provider) === 'youtube' ? session.playback_url : '');
  if (!link) return null;
  if (parseYouTubeId(link)) return { provider: 'youtube', link };
  if (parseCloudflareId(link)) return { provider: 'cloudflare', link };
  return null;
}

export function youtubeReplayLink(provider: string, link: string): string | null {
  if (normalizeStreamProvider(provider) !== 'youtube') return null;
  const id = parseYouTubeId(link);
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
}

export function parseCloudflareId(url: string): string | null {
  const v = url.trim();
  if (/^[a-f0-9]{32}$/i.test(v)) return v;
  const m = v.match(/cloudflarestream\.com\/([a-f0-9]{32})/i) ?? v.match(/videodelivery\.net\/([a-f0-9]{32})/i);
  return m?.[1] ?? null;
}

export function jitsiRoomName(sessionId: string) {
  return `campulse-${sessionId.replace(/-/g, '')}`;
}

/** Returns the embeddable player URL for a session, or null when nothing can be shown. */
export function streamEmbedUrl(provider: string, link: string, sessionId: string, displayName = ''): string | null {
  const p = normalizeStreamProvider(provider);
  if (p === 'jitsi') return `https://meet.jit.si/${jitsiRoomName(sessionId)}#userInfo.displayName=${encodeURIComponent(JSON.stringify(displayName))}&config.prejoinPageEnabled=false`;
  if (p === 'cloudflare') { const id = parseCloudflareId(link); return id ? `https://iframe.videodelivery.net/${id}` : null; }
  const id = parseYouTubeId(link);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1` : null;
}
