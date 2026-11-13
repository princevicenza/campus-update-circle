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
