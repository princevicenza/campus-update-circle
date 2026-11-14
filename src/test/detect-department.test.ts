import { describe, expect, it } from 'vitest';
import { detectDepartment } from '@/lib/campus/academic/detect-department';
describe('detectDepartment', () => {
  it('routes an English question from any department', () => expect(detectDepartment('what course i need to study english')).toBe('english'));
  it('keeps the student department when none is named', () => expect(detectDepartment('What courses should I pick for 200L?')).toBeNull());
  it('prefers the longer name', () => expect(detectDepartment('I want to cross to agricultural economics')).toBe('agricultural-economics'));
});
