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

export type AttendanceStatus = 'present' | 'late' | 'incomplete' | 'late_incomplete';
export type AttendanceRules = { attendance_min_minutes: number; attendance_late_after_minutes: number; attendance_late_policy: string };

/** Grades one attendance record against the lecturer's rules (0 = rule off). */
export function attendanceStatus(rules: AttendanceRules, record: { joined_after_minutes: number; active_seconds: number }): AttendanceStatus {
  const late = rules.attendance_late_after_minutes > 0 && record.joined_after_minutes >= rules.attendance_late_after_minutes;
  const short = rules.attendance_min_minutes > 0 && Math.floor(record.active_seconds / 60) < rules.attendance_min_minutes;
  return late && short ? 'late_incomplete' : late ? 'late' : short ? 'incomplete' : 'present';
}

export function attendanceStatusLabel(status: AttendanceStatus) {
  return status === 'present' ? 'Present' : status === 'late' ? 'Late' : status === 'incomplete' ? 'Left early' : 'Late & left early';
}

/** True when a strict late lock has closed sign-in. */
export function attendanceLocked(rules: AttendanceRules, startedAt: string | null, now: Date) {
  if (!startedAt || rules.attendance_late_policy !== 'lock' || rules.attendance_late_after_minutes <= 0) return false;
  return (now.getTime() - new Date(startedAt).getTime()) / 60000 >= rules.attendance_late_after_minutes;
}
