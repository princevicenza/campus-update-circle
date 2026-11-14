import { describe, expect, it } from 'vitest';
import { coursesForLevel, courseListAnswer } from '@/lib/campus/academic/curriculum.server';

describe('Agricultural Extension level guidance', () => {
  it.each(['100L', '200L', '300L', '400L', '500L'])('returns a unique course list for %s', level => {
    const courses = coursesForLevel(level);
    expect(courses.length).toBeGreaterThan(0);
    expect(new Set(courses.map(c => c.code)).size).toBe(courses.length);
    expect(courses.every(c => c.code.match(/\d/)?.[0] === level[0])).toBe(true);
  });
  it('preserves compulsory 200L introduction course with two units', () => {
    expect(coursesForLevel('200L').find(c => c.code === 'AXD 221')).toMatchObject({ units: 2, status: 'C', title: 'Introduction to Agricultural Extension' });
  });
  it('retains 400L SIWES with six units', () => {
    expect(coursesForLevel('400L').find(c => c.code === 'AED 499')).toMatchObject({ units: 6, status: 'C' });
  });
  it('rejects levels not supplied in the curriculum', () => { expect(() => coursesForLevel('600L')).toThrow(); });
  it('keeps generated answers limited to the selected level', () => {
    expect(courseListAnswer('500L')).toContain('AED 599');
    expect(courseListAnswer('500L')).not.toContain('AXD 221');
  });
});