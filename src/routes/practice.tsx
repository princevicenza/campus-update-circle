import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { SignInPrompt } from '@/components/campus/Forms';
import { useStudent } from '@/components/campus/AuthProvider';
import { Button } from '@/components/ui/button';
import { academicDepartments } from '@/lib/campus/academic/departments';
import { generatePractice } from '@/lib/campus/practice.functions';
import { examSeconds, grade, scorePractice, type PracticeQuestion } from '@/lib/campus/practice';

export const Route = createFileRoute('/practice')({
  head: () => ({
    meta: [
      { title: 'Practice questions & mock exams — Campulse' },
      { name: 'description', content: 'AI practice questions and timed CBT mock exams for OAU courses, with scores and full corrections.' },
      { property: 'og:title', content: 'Practice questions & mock exams — Campulse' },
      { property: 'og:description', content: 'Drill your courses, sit timed mock tests and review every correction.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: PracticePage,
});

const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L'] as const;
type Mode = 'practice' | 'exam';

function PracticePage() {
  const { user, ready } = useStudent();
  const gen = useServerFn(generatePractice);
  const [department, setDepartment] = useState<string>(academicDepartments[0]?.id ?? '');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('100L');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(10);
  const [mode, setMode] = useState<Mode>('practice');
  const [loading, setLoading] = useState(false);
  const [qs, setQs] = useState<PracticeQuestion[] | null>(null);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [current, setCurrent] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!qs || mode !== 'exam' || submitted) return;
    if (left <= 0) { setSubmitted(true); toast('Time up — your test was submitted.'); return; }
    const t = setTimeout(() => setLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [qs, mode, submitted, left]);

  const start = (list: PracticeQuestion[]) => {
    setQs(list); setPicks(list.map(() => null)); setRevealed(list.map(() => false));
    setCurrent(0); setSubmitted(false); setLeft(examSeconds(list.length));
  };

  const generate = async () => {
    if (topic.trim().length < 2) { toast.error('Type a course code or topic, e.g. SOC 201 or Research methods.'); return; }
    setLoading(true);
    try { start((await gen({ data: { department, level, topic, count } })).questions); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not prepare questions.'); }
    finally { setLoading(false); }
  };

  if (!ready) return <Shell><p className="campus-container py-12 text-sm">Loading…</p></Shell>;
  if (!user) return <Shell><div className="campus-container max-w-3xl py-12"><h1 className="mb-6 text-3xl">Practice & mock exams</h1><SignInPrompt text="practise questions and sit mock exams" /></div></Shell>;

  if (!qs) return <Shell><div className="campus-container max-w-2xl py-8">
    <h1 className="text-3xl">Practice & mock exams</h1>
    <p className="my-3 text-sm text-muted-foreground">Questions are AI-generated from your department's course outlines. Use them to study — always confirm with your lecturers.</p>
    <div className="grid gap-3 rounded-lg border bg-card p-4">
      <label className="grid gap-1 text-sm">Department
        <select className="rounded-md border bg-background p-2" value={department} onChange={e => setDepartment(e.target.value)}>
          {academicDepartments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.faculty})</option>)}
        </select></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm">Level
          <select className="rounded-md border bg-background p-2" value={level} onChange={e => setLevel(e.target.value as typeof level)}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Questions
          <select className="rounded-md border bg-background p-2" value={count} onChange={e => setCount(Number(e.target.value))}>{[5, 10, 20, 30].map(n => <option key={n}>{n}</option>)}</select></label>
      </div>
      <label className="grid gap-1 text-sm">Course or topic
        <input className="rounded-md border bg-background p-2" placeholder="e.g. SOC 201 or Classical sociological theory" value={topic} onChange={e => setTopic(e.target.value)} maxLength={200} /></label>
      <div className="grid grid-cols-2 gap-2">
        {(['practice', 'exam'] as Mode[]).map(m => <Button key={m} type="button" variant={mode === m ? 'default' : 'outline'} onClick={() => setMode(m)}>{m === 'practice' ? 'Practice (see answers)' : `Timed test (${count} min)`}</Button>)}
      </div>
      <Button onClick={generate} disabled={loading}>{loading ? 'Preparing questions…' : 'Start'}</Button>
    </div>
  </div></Shell>;

  const result = scorePractice(qs, picks);
  if (submitted) return <Shell><div className="campus-container max-w-3xl py-8">
    <div className="rounded-lg border bg-card p-5 text-center">
      <p className="text-sm text-muted-foreground">Your score</p>
      <p className="text-5xl font-bold">{result.percent}%</p>
      <p className="mt-1">{result.correct} of {result.total} correct · {grade(result.percent)}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {result.missed.length > 0 && <Button onClick={() => start(result.missed.map(i => qs[i]!))}>Retake missed ({result.missed.length})</Button>}
        <Button variant="outline" onClick={() => start(qs)}>Retake all</Button>
        <Button variant="outline" onClick={() => setQs(null)}>New test</Button>
      </div>
    </div>
    <h2 className="mt-8 mb-3 text-xl">Corrections</h2>
    <ol className="grid gap-4">{qs.map((q, i) => <li key={i} className="rounded-lg border p-4">
      <p className="font-medium">{i + 1}. {q.q}</p>
      <ul className="mt-2 grid gap-1 text-sm">{q.options.map((o, j) => <li key={j} className={j === q.answer ? 'font-semibold text-primary' : j === picks[i] ? 'text-destructive line-through' : ''}>{String.fromCharCode(65 + j)}. {o}{j === q.answer ? ' ✓' : j === picks[i] ? ' (your answer)' : ''}</li>)}</ul>
      {picks[i] === null && <p className="mt-1 text-sm text-destructive">Not answered</p>}
      <p className="mt-2 text-sm text-muted-foreground">{q.explanation}</p>
      <p className="mt-1 text-xs text-muted-foreground">{q.source}</p>
    </li>)}</ol>
  </div></Shell>;

  const q = qs[current]!;
  const shown = mode === 'practice' && revealed[current];
  const pick = (j: number) => { if (shown) return; setPicks(p => p.map((v, i) => i === current ? j : v)); };
  return <Shell><div className="campus-container max-w-3xl py-8">
    <div className="mb-4 flex items-center justify-between text-sm">
      <span>Question {current + 1} of {qs.length}</span>
      {mode === 'exam' && <span className={`font-mono font-semibold ${left < 60 ? 'text-destructive' : ''}`}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
    </div>
    <div className="rounded-lg border bg-card p-5">
      <p className="text-lg font-medium">{q.q}</p>
      <div className="mt-4 grid gap-2">{q.options.map((o, j) => {
        const cls = shown ? (j === q.answer ? 'border-primary bg-primary/10' : j === picks[current] ? 'border-destructive bg-destructive/10' : '') : picks[current] === j ? 'border-primary bg-primary/10' : '';
        return <button key={j} type="button" onClick={() => pick(j)} className={`rounded-md border p-3 text-left text-sm ${cls}`}>{String.fromCharCode(65 + j)}. {o}</button>;
      })}</div>
      {shown && <p className="mt-3 text-sm"><strong>{picks[current] === q.answer ? 'Correct.' : 'Not quite.'}</strong> {q.explanation}</p>}
      {mode === 'practice' && !shown && <Button className="mt-3" variant="outline" disabled={picks[current] === null} onClick={() => setRevealed(r => r.map((v, i) => i === current || v))}>Check answer</Button>}
    </div>
    <div className="mt-4 flex flex-wrap gap-1">{qs.map((_, i) => <button key={i} type="button" onClick={() => setCurrent(i)} className={`size-8 rounded border text-xs ${i === current ? 'border-primary font-bold' : ''} ${picks[i] !== null ? 'bg-muted' : ''}`}>{i + 1}</button>)}</div>
    <div className="mt-4 flex justify-between gap-2">
      <Button variant="outline" disabled={current === 0} onClick={() => setCurrent(c => c - 1)}>Previous</Button>
      {current < qs.length - 1 ? <Button onClick={() => setCurrent(c => c + 1)}>Next</Button> : <Button onClick={() => setSubmitted(true)}>Submit</Button>}
    </div>
  </div></Shell>;
}
