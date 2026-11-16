import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { SignInPrompt } from '@/components/campus/Forms';
import { useStudent } from '@/components/campus/AuthProvider';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { availability, modeLabel, type AssessmentMode, type AssessmentQuestion } from '@/lib/campus/assessments';

export const Route = createFileRoute('/tests')({
  head: () => ({
    meta: [
      { title: 'Lecturer tests & exams — My Campulse' },
      { name: 'description', content: 'Take the CBT tests and exams your lecturers set, with one attempt, fair timing and instant grades.' },
      { property: 'og:title', content: 'Lecturer tests & exams — My Campulse' },
      { property: 'og:description', content: 'Official course tests from your lecturers, graded automatically.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: TestsPage,
});

type Item = { id: string; course_code: string; title: string; author_name: string; mode: string; duration_minutes: number; starts_at: string | null; ends_at: string | null; question_count: number; status: string; percent: number | null; grade: string | null; show_results: boolean };
type Live = { id: string; title: string; course_code: string; deadline: string; questions: { q: string; options: string[] }[] };
type Review = { score: number; total: number; percent: number; grade: string; questions: AssessmentQuestion[]; picks: (number | null)[] };
const fmt = (v: string | null) => (v ? new Date(v).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function TestsPage() {
  const { user, ready } = useStudent();
  const [items, setItems] = useState<Item[]>([]);
  const [live, setLive] = useState<Live | null>(null);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const picksRef = useRef<(number | null)[]>([]);
  const [cur, setCur] = useState(0);
  const [left, setLeft] = useState(0);
  const [review, setReview] = useState<Review | null>(null);
  const sent = useRef(false);

  const load = () => supabase.rpc('my_assessments').then(({ data }) => setItems((data ?? []) as Item[]));
  useEffect(() => { if (user) void load(); }, [user]);

  const submit = async () => {
    if (!live || sent.current) return; sent.current = true;
    const { data, error } = await supabase.rpc('submit_assessment', { _id: live.id, _picks: picksRef.current });
    if (error) { toast.error(error.message); sent.current = false; return; }
    const r = data as unknown as Review & { hidden?: boolean };
    setLive(null); void load();
    if (r.hidden) toast.success('Submitted. Your lecturer will release the scores.'); else setReview(r);
  };

  useEffect(() => {
    if (!live) return;
    const tick = () => { const s = Math.max(0, Math.round((Date.parse(live.deadline) - Date.now()) / 1000)); setLeft(s); if (s === 0) { toast('Time up — your answers were submitted.'); void submit(); } };
    tick(); const t = setInterval(tick, 1000); return () => clearInterval(t);
  }, [live]);

  const begin = async (it: Item) => {
    if (it.status === 'not_started' && !confirm(`You have only ONE attempt at ${it.course_code} ${it.title}. Your timer starts now. Continue?`)) return;
    const { data, error } = await supabase.rpc('start_assessment', { _id: it.id });
    if (error) { toast.error(error.message); return; }
    const d = data as unknown as Omit<Live, 'id'>;
    picksRef.current = d.questions.map(() => null);
    sent.current = false; setReview(null); setLive({ ...d, id: it.id }); setPicks(picksRef.current); setCur(0);
  };
  const openReview = async (id: string) => {
    const { data } = await supabase.rpc('my_assessment_review', { _id: id });
    if (data) setReview(data as unknown as Review); else toast('Your lecturer has not released corrections for this test.');
  };

  if (!ready) return <Shell><p className="campus-container py-12 text-sm">Loading…</p></Shell>;
  if (!user) return <Shell><div className="campus-container max-w-3xl py-12"><h1 className="mb-6 text-3xl">Lecturer tests & exams</h1><SignInPrompt text="take tests set by your lecturers" /></div></Shell>;

  if (live) {
    const q = live.questions[cur]!;
    return <Shell><div className="campus-container max-w-2xl py-6">
      <div className="sticky top-14 z-10 flex items-center justify-between gap-2 rounded-md border bg-card p-3"><span className="min-w-0 truncate font-semibold">{live.course_code} · {live.title}</span><span className={`font-mono text-lg font-bold ${left < 60 ? 'text-destructive' : ''}`}>{clock(left)}</span></div>
      <p className="mt-4 text-sm text-muted-foreground">Question {cur + 1} of {live.questions.length}</p>
      <h2 className="mt-1 text-xl break-words">{q.q}</h2>
      <div className="mt-3 grid gap-2">{q.options.map((o, i) => <button key={i} onClick={() => { picksRef.current = picksRef.current.map((v, j) => (j === cur ? i : v)); setPicks(picksRef.current); }} className={`rounded-md border p-3 text-left text-sm ${picks[cur] === i ? 'border-primary bg-primary/10' : ''}`}>{String.fromCharCode(65 + i)}. {o}</button>)}</div>
      <div className="mt-4 flex justify-between gap-2">
        <Button variant="outline" disabled={cur === 0} onClick={() => setCur(c => c - 1)}>Previous</Button>
        {cur < live.questions.length - 1 ? <Button onClick={() => setCur(c => c + 1)}>Next</Button> : <Button onClick={() => { if (confirm('Submit now? You cannot retake this test.')) void submit(); }}>Submit</Button>}
      </div>
      <div className="mt-5 flex flex-wrap gap-1">{live.questions.map((_, i) => <button key={i} onClick={() => setCur(i)} className={`size-8 rounded text-xs ${i === cur ? 'ring-2 ring-primary' : ''} ${picks[i] !== null ? 'bg-primary text-primary-foreground' : 'border'}`}>{i + 1}</button>)}</div>
    </div></Shell>;
  }

  return <Shell><div className="campus-container max-w-3xl py-8">
    <h1 className="text-3xl">Lecturer tests & exams</h1>
    <p className="mt-2 text-sm text-muted-foreground">Official tests set by your lecturers for your department and level. One attempt each — the timer keeps running even if you close the page.</p>
    {review && <div className="mt-6 rounded-lg border bg-card p-4">
      <p className="text-2xl font-bold">{review.score}/{review.total} · {review.percent}% · Grade {review.grade}</p>
      <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm">{review.questions.map((q, i) => { const p = review.picks[i]; const ok = p === q.answer; return <li key={i}><p className="break-words">{q.q}</p><p className={ok ? 'text-success' : 'text-destructive'}>Your answer: {p == null ? 'None' : q.options[p]} {ok ? '✓' : `· Correct: ${q.options[q.answer]}`}</p>{q.explanation && <p className="text-muted-foreground">{q.explanation}</p>}</li>; })}</ol>
      <Button className="mt-3" variant="outline" onClick={() => setReview(null)}>Close</Button></div>}
    <div className="mt-6 grid gap-3">
      {items.length === 0 && <p className="text-sm text-muted-foreground">No tests for your department and level yet. Make sure your profile shows the right department and level.</p>}
      {items.map(it => { const av = availability(it.starts_at, it.ends_at); return <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <div className="min-w-0"><p className="font-semibold break-words">{it.course_code} · {it.title}</p>
          <p className="text-xs text-muted-foreground">{it.author_name} · {it.question_count} questions · {modeLabel(it.mode as AssessmentMode, it.duration_minutes)}</p>
          {it.starts_at && <p className="text-xs text-muted-foreground">{fmt(it.starts_at)} – {fmt(it.ends_at)}</p>}</div>
        {it.status === 'done' ? (it.show_results ? <Button size="sm" variant="outline" onClick={() => void openReview(it.id)}>{it.percent}% · {it.grade} — review</Button> : <span className="text-sm">Submitted · awaiting scores</span>)
          : it.status === 'in_progress' ? <Button size="sm" onClick={() => void begin(it)}>Continue (timer running)</Button>
          : av === 'upcoming' ? <span className="text-sm">Opens {fmt(it.starts_at)}</span>
          : av === 'closed' ? <span className="text-sm text-muted-foreground">Closed — missed</span>
          : <Button size="sm" onClick={() => void begin(it)}>Start test</Button>}
      </div>; })}
    </div>
  </div></Shell>;
}
