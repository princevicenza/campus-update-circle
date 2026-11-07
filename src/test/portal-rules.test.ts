import { describe, it, expect } from 'vitest';
import { forYou, forGraduates, portalPath } from '@/lib/campus/portal';
import { levels } from '@/lib/campus/data';
const me = { faculty: 'Computing', department: 'Cyber Security', level: '200L' };
const post = (faculty: string, department = '', level = '') => ({ faculty, department, level });
describe('student portal "for you" feed', () => {
  it('hides other faculties', () => { expect(forYou([post('Law')], me)).toHaveLength(0); });
  it('hides other levels', () => { expect(forYou([post('Computing', '', '400L')], me)).toHaveLength(0); });
  it('hides other departments in the same faculty', () => { expect(forYou([post('Computing', 'Software Engineering')], me)).toHaveLength(0); });
  it('keeps campus-wide updates', () => { expect(forYou([post(''), post('Campus-wide')], me)).toHaveLength(2); });
  it('puts own department first', () => { const a = post(''), b = post('Computing', 'Cyber Security'); expect(forYou([a, b], me)[0]).toBe(b); });
});

describe('graduate portal', () => {
  it('offers Graduate immediately after 400L without removing longer programmes', () => {
    expect(levels[levels.indexOf('400L') + 1]).toBe('Graduate');
    expect(levels).toContain('600L');
  });
  it('opens the graduate portal for graduate profiles', () => {
    expect(portalPath('Graduate')).toBe('/graduate-portal');
    expect(portalPath('400L')).toBe('/portal');
  });
  it('includes graduate-targeted after-school information', () => {
    const update = { ...post('Computing', '', 'Graduate'), category: 'Announcements' };
    expect(forGraduates([update], me)).toEqual([update]);
  });
  it('excludes undergraduate-only information', () => {
    expect(forGraduates([{ ...post('Computing', '', '400L'), category: 'Opportunities' }], me)).toEqual([]);
  });
  it('includes open opportunities but not unrelated all-level campus news', () => {
    const job = { ...post(''), category: 'Opportunities' };
    expect(forGraduates([job, { ...post(''), category: 'Campus news' }], me)).toEqual([job]);
  });
});
