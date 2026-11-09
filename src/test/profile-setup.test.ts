import { describe, it, expect } from 'vitest';
import { profileComplete } from '@/lib/campus/profile-setup';

const base = { display_name: 'Tunde', faculty: 'Science', department: 'Physics', level: '200L', account_type: 'student' };
describe('profile setup is required', () => {
  it('student needs faculty, department and level', () => {
    expect(profileComplete(base)).toBe(true);
    expect(profileComplete({ ...base, level: '' })).toBe(false);
    expect(profileComplete({ ...base, department: '' })).toBe(false);
  });
  it('lecturer needs no level', () => {
    expect(profileComplete({ ...base, level: '', account_type: 'lecturer' })).toBe(true);
  });
  it('placeholder name "Student" is not accepted', () => {
    expect(profileComplete({ ...base, display_name: 'Student' })).toBe(false);
  });
});
