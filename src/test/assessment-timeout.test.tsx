import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '@/routes/tests';

const { rpc, student } = vi.hoisted(() => ({ rpc: vi.fn(), student: { user: { id: 'student' }, ready: true } }));
vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (options: unknown) => ({ options }) }));
vi.mock('@/components/Shell', () => ({ Shell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/components/campus/Forms', () => ({ SignInPrompt: () => null }));
vi.mock('@/components/campus/AuthProvider', () => ({ useStudent: () => student }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

const questions = [
  { q: 'First question?', options: ['First A', 'First B'], answer: 1 },
  { q: 'Second question?', options: ['Second A', 'Second B'], answer: 0 },
];
const Page = Route.options.component as React.ComponentType;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date('2026-11-16T12:00:00Z'));
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  rpc.mockReset();
  rpc.mockImplementation(async (name: string, args?: { _picks: (number | null)[] }) => {
    if (name === 'my_assessments') return { data: [{ id: 'test-1', course_code: 'SOC 201', title: 'Timed test', status: 'not_started', mode: 'flexible', duration_minutes: 1, question_count: 2 }], error: null };
    if (name === 'start_assessment') return { data: { title: 'Timed test', course_code: 'SOC 201', deadline: '2026-11-16T12:01:00Z', questions }, error: null };
    const picks = args?._picks ?? [];
    const score = questions.filter((q, i) => picks[i] === q.answer).length;
    return { data: { score, total: 2, percent: score * 50, grade: score === 2 ? 'A' : 'F', questions, picks }, error: null };
  });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

async function answerTest() {
  await act(async () => { render(<Page />); });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Start test' })); });
  fireEvent.click(screen.getByRole('button', { name: 'B. First B' }));
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.click(screen.getByRole('button', { name: 'A. Second A' }));
}

describe('lecturer assessment submission', () => {
  it('submits the latest selections exactly once at timeout and displays their score', async () => {
    await answerTest();
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(rpc).toHaveBeenCalledWith('submit_assessment', { _id: 'test-1', _picks: [1, 0] });
    expect(screen.getByText('2/2 · 100% · Grade A')).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
    expect(rpc.mock.calls.filter(([name]) => name === 'submit_assessment')).toHaveLength(1);
  });
  it('keeps manual submission using the latest selections', async () => {
    await answerTest();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Submit' })); });
    expect(rpc).toHaveBeenCalledWith('submit_assessment', { _id: 'test-1', _picks: [1, 0] });
    expect(screen.getByText('2/2 · 100% · Grade A')).toBeInTheDocument();
  });
});