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

import { attendanceLocked, attendanceStatus } from '@/lib/campus/live-sessions';
const rules = { attendance_min_minutes: 30, attendance_late_after_minutes: 10, attendance_late_policy: 'mark_late' };
describe('lecturer attendance rules', () => {
  it('30 active minutes on time counts as present', () => {
    expect(attendanceStatus(rules, { joined_after_minutes: 2, active_seconds: 30 * 60 })).toBe('present');
  });
  it('under 30 active minutes is left early', () => {
    expect(attendanceStatus(rules, { joined_after_minutes: 2, active_seconds: 29 * 60 })).toBe('incomplete');
  });
  it('joining at minute 10 or later is late', () => {
    expect(attendanceStatus(rules, { joined_after_minutes: 10, active_seconds: 40 * 60 })).toBe('late');
  });
  it('rules set to 0 mark everyone present', () => {
    expect(attendanceStatus({ ...rules, attendance_min_minutes: 0, attendance_late_after_minutes: 0 }, { joined_after_minutes: 50, active_seconds: 60 })).toBe('present');
  });
  it('strict lock closes sign-in after 10 minutes', () => {
    const start = '2026-11-13T09:00:00Z';
    const lock = { ...rules, attendance_late_policy: 'lock' };
    expect(attendanceLocked(lock, start, new Date('2026-11-13T09:09:00Z'))).toBe(false);
    expect(attendanceLocked(lock, start, new Date('2026-11-13T09:10:00Z'))).toBe(true);
    expect(attendanceLocked(rules, start, new Date('2026-11-13T09:30:00Z'))).toBe(false);
  });
});

import { attendanceStatus as gradeAttendance } from '@/lib/campus/live-sessions';
describe('lecturer attendance overrides', () => {
  const rules = { attendance_min_minutes: 30, attendance_late_after_minutes: 10, attendance_late_policy: 'lock' };
  it('excusing a student who dropped off overrides "late & left early"', () => {
    expect(gradeAttendance(rules, { joined_after_minutes: 15, active_seconds: 300, override_status: 'excused' })).toBe('excused');
  });
  it('marking present overrides a short stay', () => {
    expect(gradeAttendance(rules, { joined_after_minutes: 0, active_seconds: 60, override_status: 'present' })).toBe('present');
  });
  it('marking absent overrides a full stay', () => {
    expect(gradeAttendance(rules, { joined_after_minutes: 0, active_seconds: 3600, override_status: 'absent' })).toBe('absent');
  });
  it('no override keeps automatic grading', () => {
    expect(gradeAttendance(rules, { joined_after_minutes: 12, active_seconds: 3600, override_status: '' })).toBe('late');
  });
});

import { parseYouTubeId, streamEmbedUrl, liveReplaySource, youtubeReplayLink } from '@/lib/campus/live-sessions';
describe('stream links', () => {
  it('reads YouTube watch, short and live links', () => {
    expect(parseYouTubeId('https://www.youtube.com/watch?v=abcDEF12345')).toBe('abcDEF12345');
    expect(parseYouTubeId('https://youtu.be/abcDEF12345?t=3')).toBe('abcDEF12345');
    expect(parseYouTubeId('https://youtube.com/live/abcDEF12345')).toBe('abcDEF12345');
    expect(parseYouTubeId('https://example.com/x')).toBeNull();
  });
  it('gives each class its own Jitsi room', () => {
    expect(streamEmbedUrl('jitsi', '', 'a-b')).toContain('meet.jit.si/campulse-ab');
  });
  it('rejects lookalike hosts and incomplete video IDs', () => {
    expect(parseYouTubeId('https://evil.example/youtube.com/live/abcDEF12345')).toBeNull();
    expect(parseYouTubeId('https://youtube.com.evil.example/watch?v=abcDEF12345')).toBeNull();
    expect(parseYouTubeId('https://youtube.com/live/abcDEF123456')).toBeNull();
  });
  it('saves a canonical YouTube replay link on ending', () => {
    expect(youtubeReplayLink('youtube', 'https://youtu.be/abcDEF12345')).toBe('https://www.youtube.com/watch?v=abcDEF12345');
    expect(youtubeReplayLink('jitsi', '')).toBeNull();
  });
  it('uses the YouTube live link as a replay fallback', () => {
    expect(liveReplaySource({ stream_provider: 'youtube', playback_url: 'https://youtube.com/live/abcDEF12345', recording_url: '' })).toEqual({ provider: 'youtube', link: 'https://youtube.com/live/abcDEF12345' });
  });
  it('plays Cloudflare recordings with the Cloudflare player', () => {
    const link = 'https://videodelivery.net/0123456789abcdef0123456789abcdef';
    expect(liveReplaySource({ stream_provider: 'cloudflare', playback_url: '', recording_url: link })).toEqual({ provider: 'cloudflare', link });
  });
  it('does not treat a Jitsi meeting as an automatic recording', () => {
    expect(liveReplaySource({ stream_provider: 'jitsi', playback_url: 'https://meet.jit.si/campulse-test', recording_url: '' })).toBeNull();
  });
});
