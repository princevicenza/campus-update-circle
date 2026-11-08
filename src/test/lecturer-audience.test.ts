import { describe, expect, it } from 'vitest';
import { myEntries, noticeForStudent, reachesStudent, type TimetableEntry } from '@/lib/campus/timetable';

const me = { id: 's1', department: 'Mathematics', level: '200L' };
const entry = (x: Partial<TimetableEntry>): TimetableEntry => ({ id: 'e', owner_id: 'l1', scope: 'class', room_id: null, course_code: 'CSC 201', title: '', day_of_week: 1, start_time: '08:00', end_time: '10:00', mode: 'physical', venue: '', note: '', department: 'Computer Science', level: '200L', extra_departments: [], ...x });

describe('lecturer audience', () => {
  it('class reaches students in an extra department offering the course', () => {
    expect(myEntries([entry({ extra_departments: ['Mathematics'] })], me, new Set(), new Set())).toHaveLength(1);
  });
  it('class does not reach a department that was not picked', () => {
    expect(myEntries([entry({})], me, new Set(), new Set())).toHaveLength(0);
  });
  it('wrong level is not reached', () => {
    expect(reachesStudent({ department: 'Mathematics', level: '300L' }, me)).toBe(false);
  });
  it('notice for a course on my timetable shows even outside my department', () => {
    expect(noticeForStudent({ course_code: 'csc201', department: 'Physics', level: '400L' }, me, new Set(['CSC201']))).toBe(true);
  });
  it('unrelated notice is hidden', () => {
    expect(noticeForStudent({ course_code: 'PHY 101', department: 'Physics', level: '100L' }, me, new Set(['CSC201']))).toBe(false);
  });
});
