import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { GraduationCap, LoaderCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { askAcademicAdviser } from '@/lib/campus/academic.functions';
import { academicDepartments } from '@/lib/campus/academic/departments';
import { detectDepartment } from '@/lib/campus/academic/detect-department';

const levels = ['100L', '200L', '300L', '400L', '500L', '600L'] as const;
const faculties = [...new Set(academicDepartments.map(d => d.faculty))];
type Level = typeof levels[number];
const norm = (v: string) => v.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '');
/** Matches a saved profile department (e.g. "Sociology and Anthropology") to a handbook id. */
export function departmentIdFor(profileDept?: string | null) {
  const want = norm(profileDept ?? '');
  if (!want) return '';
  const hit = academicDepartments.find(d => norm(d.name) === want || norm(d.id) === want)
    ?? academicDepartments.find(d => want.startsWith(norm(d.name)) || norm(d.name).startsWith(want) || want.includes(norm(d.id)));
  return hit?.id ?? '';
}
export function AcademicAdviser({ profileLevel, profileDepartment }: { profileLevel?: string | null; profileDepartment?: string | null }) {
  const [level, setLevel] = useState<Level>(levels.find(l => l === profileLevel) ?? '100L');
  const [department, setDepartment] = useState<string>(() => departmentIdFor(profileDepartment));
  const deptName = academicDepartments.find(d => d.id === department)?.name ?? '';
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asked, setAsked] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ask = useServerFn(askAcademicAdviser);
  async function submit(value: string) {
    if (busy || value.trim().length < 3) return;
    const targetDepartment = detectDepartment(value) ?? department;
    if (!targetDepartment) {
      setError('No handbook is available for your department yet. Choose an available department or name one in your question.');
      return;
    }
    setBusy(true); setError(''); setAnswer(''); setAsked(value);
    try { const result = await ask({ data: { question: value, level, department: targetDepartment } }); setAnswer(result.answer); if (result.department) setDepartment(result.department); }
    catch (e) { setError(e instanceof Error ? e.message : 'Your answer could not be loaded. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section aria-labelledby="academic-adviser-title" className="mb-8 min-w-0 border-y border-border py-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 id="academic-adviser-title" className="flex items-center gap-2 text-xl"><GraduationCap className="size-5 text-primary" />Academic adviser</h2><p className="mt-1 text-sm text-muted-foreground">Answers from official department handbooks</p></div>
      <div className="grid w-full grid-cols-1 gap-3 min-[420px]:grid-cols-[minmax(0,1fr)_auto] sm:flex sm:w-auto sm:flex-wrap sm:items-center"><label className="flex min-w-0 items-center gap-2 text-sm">Department<select aria-label="Department" value={department} disabled={busy} onChange={e => { setDepartment(e.target.value); setAnswer(''); setError(''); }} className="h-9 min-w-0 flex-1 sm:max-w-[14rem] rounded-md border border-input bg-background px-2 text-foreground"><option value="">Choose a department</option>{faculties.map(f => <optgroup key={f} label={f}>{academicDepartments.filter(d => d.faculty === f).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>)}</select></label>
      <label className="flex items-center gap-2 text-sm">Level<select aria-label="Academic level" value={level} disabled={busy} onChange={e => { const next = levels.find(l => l === e.target.value); if (next) { setLevel(next); setAnswer(''); setError(''); } }} className="h-9 rounded-md border border-input bg-background px-3 text-foreground">{levels.map(l => <option key={l}>{l}</option>)}</select></label></div></div>
    <p className="mb-3 text-xs text-muted-foreground">Curious about another department or planning to change course? Just name it in your question (e.g. “What courses do I need to study English?”) and the adviser switches handbook automatically, or pick one above.</p>
    {!department && <p role="status" className="mb-3 text-sm text-muted-foreground">{profileDepartment ? `No handbook is available for ${profileDepartment} yet.` : 'No department handbook is selected.'}</p>}
    <form onSubmit={e => { e.preventDefault(); void submit(question); }} className="flex flex-col gap-3 sm:flex-row"><label className="min-w-0 flex-1"><span className="sr-only">Your academic question</span><textarea aria-label="Your academic question" value={question} onChange={e => setQuestion(e.target.value)} maxLength={1200} rows={2} placeholder={deptName ? `What courses should I pick for ${deptName} ${level}?` : 'What courses do I need to study English?'} className="w-full resize-y rounded-md border border-input bg-background p-3 text-sm text-foreground" /></label><Button type="submit" disabled={busy || question.trim().length < 3}>{busy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Send />}Ask adviser</Button></form>
    <Button variant="link" className="mt-2 px-0" disabled={busy || !department} onClick={() => void submit(`List my ${level} courses`)}>View {level} courses</Button>
    {busy && <p role="status" className="mt-4 text-sm text-muted-foreground">Checking the handbook…</p>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    {answer && <div aria-live="polite" className="mt-5 border-l-2 border-primary pl-4"><p className="mb-3 break-words text-sm font-semibold">{asked}</p><p data-testid="academic-answer" className="whitespace-pre-wrap break-words text-sm leading-7">{answer}</p></div>}
  </section>;
}