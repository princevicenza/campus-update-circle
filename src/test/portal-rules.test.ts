import { describe, it, expect } from 'vitest';
import { forYou } from '@/lib/campus/portal';
const me = { faculty: 'Computing', department: 'Cyber Security', level: '200L' };
const post = (faculty: string, department = '', level = '') => ({ faculty, department, level });
describe('student portal "for you" feed', () => {
  it('hides other faculties', () => { expect(forYou([post('Law')], me)).toHaveLength(0); });
  it('hides other levels', () => { expect(forYou([post('Computing', '', '400L')], me)).toHaveLength(0); });
  it('hides other departments in the same faculty', () => { expect(forYou([post('Computing', 'Software Engineering')], me)).toHaveLength(0); });
  it('keeps campus-wide updates', () => { expect(forYou([post(''), post('Campus-wide')], me)).toHaveLength(2); });
  it('puts own department first', () => { const a = post(''), b = post('Computing', 'Cyber Security'); expect(forYou([a, b], me)[0]).toBe(b); });
});
