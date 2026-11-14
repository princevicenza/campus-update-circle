import { describe, it, expect } from 'vitest';
import { departmentIdFor } from '@/components/campus/AcademicAdviser';
describe('adviser default department', () => {
  it('opens Sociology for a Sociology and Anthropology student', () => {
    expect(departmentIdFor('Sociology and Anthropology')).toBe('sociology');
  });
});
