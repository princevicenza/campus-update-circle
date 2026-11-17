import { describe, it, expect } from 'vitest';
import { courseMaterialsNote } from '@/lib/campus/academic/course-materials';
describe('SCSN course materials', () => {
  it('CHM 101 shows the ₦15,000 package', () => expect(courseMaterialsNote('what do I need for chm101')).toContain('₦15,000'));
  it('CHM 213 shows only the ₦17,000 package', () => { const n = courseMaterialsNote('CHM 213 manual'); expect(n).toContain('₦17,000'); expect(n).not.toContain('₦12,000'); });
  it('CHM 207 shows both 200L packages', () => { const n = courseMaterialsNote('CHM 207'); expect(n).toContain('₦12,000'); expect(n).toContain('₦17,000'); });
  it('class reps only', () => expect(courseMaterialsNote('CHM 107')).toContain('Class Representative only'));
  it('other courses get nothing', () => expect(courseMaterialsNote('SOC 201')).toBe(''));
});
