import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AcademicAdviser, departmentIdFor } from '@/components/campus/AcademicAdviser';
const ask = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-start', () => ({ useServerFn: () => ask }));
vi.mock('@/lib/campus/academic.functions', () => ({ askAcademicAdviser: vi.fn() }));
beforeEach(() => { cleanup(); ask.mockReset(); });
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
  it('does not request courses from another handbook when the profile has none', () => {
    render(<AcademicAdviser profileDepartment="Computer Science and Engineering" profileLevel="200L" />);
    fireEvent.click(screen.getByRole('button', { name: 'View 200L courses' }));
    fireEvent.change(screen.getByLabelText('Your academic question'), { target: { value: 'List my 200L courses' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ask adviser' }));
    expect(ask).not.toHaveBeenCalled();
  });
  it('allows an explicit English question even without a profile handbook', async () => {
    ask.mockResolvedValue({ department: 'english', answer: 'Sourced English answer' });
    render(<AcademicAdviser profileDepartment="Computer Science and Engineering" profileLevel="200L" />);
    fireEvent.change(screen.getByLabelText('Your academic question'), { target: { value: 'What courses do I need to study English?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ask adviser' }));
    await waitFor(() => expect(ask).toHaveBeenCalledWith({ data: { department: 'english', level: '200L', question: 'What courses do I need to study English?' } }));
  });
});
