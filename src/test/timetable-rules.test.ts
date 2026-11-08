import { describe, it, expect } from 'vitest';
import { dueAlerts, myEntries, type TimetableEntry } from '@/lib/campus/timetable';
const e = (o: Partial<TimetableEntry>): TimetableEntry => ({ id:'a', owner_id:'u', scope:'class', room_id:null, course_code:'SOC 201', title:'', day_of_week:1, start_time:'10:00', end_time:'12:00', mode:'physical', venue:'BOOC', note:'', department:'Sociology', level:'200L', ...o });
const mon = (h: number, m: number) => new Date(2026, 10, 9, h, m); // Monday
describe('class bells', () => {
  it('rings 30 minutes before class', () => {
    expect(dueAlerts([e({})], mon(9, 29), mon(9, 30)).map(a => a.kind)).toEqual(['soon']);
  });
  it('rings 1 hour before a 10:00 class', () => {
    expect(dueAlerts([e({})], mon(8, 59), mon(9, 0)).map(a => a.kind)).toEqual(['hour']);
  });
  it('rings when class starts', () => {
    expect(dueAlerts([e({})], mon(9, 59), mon(10, 0)).map(a => a.kind)).toEqual(['start']);
  });
  it('does not ring on other days', () => {
    expect(dueAlerts([e({ day_of_week: 2 })], mon(9, 29), mon(10, 0))).toEqual([]);
  });
});
describe('who follows which timetable', () => {
  const me = { id: 'me', department: 'Sociology', level: '200L' };
  it('gets class rep timetable for own department and level', () => {
    expect(myEntries([e({}), e({ id: 'b', level: '300L' })], me, new Set(), new Set()).map(x => x.id)).toEqual(['a']);
  });
  it('hidden courses are dropped', () => {
    expect(myEntries([e({})], me, new Set(['a']), new Set())).toEqual([]);
  });
  it('room meetings only for members', () => {
    const r = e({ id: 'r', scope: 'room', room_id: 'room1' });
    expect(myEntries([r], me, new Set(), new Set(['room1'])).length).toBe(1);
    expect(myEntries([r], me, new Set(), new Set()).length).toBe(0);
  });
});
