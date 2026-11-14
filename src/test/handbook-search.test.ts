import { describe, expect, it } from 'vitest';
import { rankPages, unsupportedCodes } from '@/lib/campus/academic/handbook-search';
import { academicDepartments } from '@/lib/campus/academic/departments';
import { readdirSync } from 'node:fs';

describe('handbook adviser', () => {
  it('flags course codes that are not in the handbook pages', () => {
    expect(unsupportedCodes('Take SOC 201 and SOC 999', 'SOC 201 Introduction')).toEqual(['SOC 999']);
  });
  it('ranks the page listing the selected level first', () => {
    const pages = [{ page: 1, text: 'History of the department and staff list' }, { page: 2, text: '200 Level Harmattan SOC 201 SOC 203 SOC 205' }];
    expect(rankPages(pages, 'what courses for sociology', '200L', 1)[0]?.page).toBe(2);
  });
  it('has an indexed handbook file for every listed department', () => {
    const files = readdirSync('src/lib/campus/academic/handbooks');
    for (const d of academicDepartments) expect(files).toContain(`${d.id}.server.json`);
    expect(academicDepartments.find(d => d.id === 'sociology')).toBeTruthy();
  });
});
