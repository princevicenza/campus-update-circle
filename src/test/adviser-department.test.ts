import { describe, it, expect } from 'vitest';
import { departmentIdFor } from '@/components/campus/AcademicAdviser';
describe('adviser default department', () => {
  it('opens Sociology for a Sociology and Anthropology student', () => {
    expect(departmentIdFor('Sociology and Anthropology')).toBe('sociology');
  });
  it.each(['Computer Science and Engineering', 'Cyber Security', 'Business Law', 'Pharmacology', 'Civil Engineering', 'Nursing Science', 'Mass Communication', 'History'])('does not substitute an unrelated handbook for %s', department => {
    expect(departmentIdFor(department)).toBe('');
  });
  it.each([null, undefined, ''])('leaves the handbook unselected when the profile department is missing (%s)', department => {
    expect(departmentIdFor(department)).toBe('');
  });
});
