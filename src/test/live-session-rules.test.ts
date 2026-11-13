import { describe, expect, it } from 'vitest';
import { canAttendLiveSession, canTransitionLiveSession, liveSessionForStudent } from '@/lib/campus/live-sessions';

const audience = { course_code: 'CSC 201', department: 'Computer Science', level: '200L', extra_departments: [] as string[] };
const me = { department: 'Mathematics', level: '200L' };

describe('live session lifecycle', () => {
  it('a scheduled session can go live', () => {
    expect(canTransitionLiveSession('scheduled', 'live')).toBe(true);
  });
  it('a scheduled session cannot skip straight to ended', () => {
    expect(canTransitionLiveSession('scheduled', 'ended')).toBe(false);
  });
  it('a live session can end', () => {
    expect(canTransitionLiveSession('live', 'ended')).toBe(true);
  });
  it('an ended session cannot reopen', () => {
    expect(canTransitionLiveSession('ended', 'live')).toBe(false);
  });
  it('a cancelled session cannot reopen', () => {
    expect(canTransitionLiveSession('cancelled', 'live')).toBe(false);
  });
});

describe('live session audience and attendance', () => {
  it('an extra department offering the course can attend', () => {
    expect(liveSessionForStudent({ ...audience, extra_departments: ['Mathematics'] }, me, new Set())).toBe(true);
  });
  it('an unselected department cannot see the session', () => {
    expect(liveSessionForStudent(audience, me, new Set())).toBe(false);
  });
  it('the wrong level cannot see the session', () => {
    expect(liveSessionForStudent({ ...audience, department: 'Mathematics', level: '300L' }, me, new Set())).toBe(false);
  });
  it('a course on the student timetable grants access across departments', () => {
    expect(liveSessionForStudent(audience, me, new Set(['CSC201']))).toBe(true);
  });
  it('attendance is open only while live and enabled', () => {
    expect(canAttendLiveSession({ status: 'live', attendance_enabled: true })).toBe(true);
    expect(canAttendLiveSession({ status: 'scheduled', attendance_enabled: true })).toBe(false);
    expect(canAttendLiveSession({ status: 'live', attendance_enabled: false })).toBe(false);
  });
});
