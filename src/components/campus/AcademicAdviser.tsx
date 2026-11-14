import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { GraduationCap, LoaderCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { askAcademicAdviser } from '@/lib/campus/academic.functions';

const levels = ['100L', '200L', '300L', '400L', '500L'] as const;
type Level = typeof levels[number];
export function AcademicAdviser({ profileLevel }: { profileLevel?: string | null }) {
  const [level, setLevel] = useState<Level>(levels.find(l => l === profileLevel) ?? '100L');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asked, setAsked] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ask = useServerFn(askAcademicAdviser);
  async function submit(value: string) {
    if (busy || value.trim().length < 3) return;
    setBusy(true); setError(''); setAnswer(''); setAsked(value);
    try { const result = await ask({ data: { question: value, level } }); setAnswer(result.answer); }
    catch (e) { setError(e instanceof Error ? e.message : 'Your answer could not be loaded. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section aria-labelledby="academic-adviser-title" className="mb-8 min-w-0 border-y border-border py-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 id="academic-adviser-title" className="flex items-center gap-2 text-xl"><GraduationCap className="size-5 text-primary" />Academic adviser</h2><p className="mt-1 text-sm text-muted-foreground">Agricultural Extension · BSc / BAgric</p></div>
      <label className="flex items-center gap-2 text-sm">Level<select aria-label="Academic level" value={level} disabled={busy} onChange={e => { const next = levels.find(l => l === e.target.value); if (next) { setLevel(next); setAnswer(''); setError(''); } }} className="h-9 rounded-md border border-input bg-background px-3 text-foreground">{levels.map(l => <option key={l}>{l}</option>)}</select></label></div>
    <form onSubmit={e => { e.preventDefault(); void submit(question); }} className="flex flex-col gap-3 sm:flex-row"><label className="min-w-0 flex-1"><span className="sr-only">Your academic question</span><textarea aria-label="Your academic question" value={question} onChange={e => setQuestion(e.target.value)} maxLength={1200} rows={2} placeholder={`What courses should I pick for Agricultural Extension ${level}?`} className="w-full resize-y rounded-md border border-input bg-background p-3 text-sm text-foreground" /></label><Button type="submit" disabled={busy || question.trim().length < 3}>{busy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Send />}Ask adviser</Button></form>
    <Button variant="link" className="mt-2 px-0" disabled={busy} onClick={() => void submit(`List my ${level} courses`)}>View {level} courses</Button>
    {busy && <p role="status" className="mt-4 text-sm text-muted-foreground">Checking the curriculum…</p>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    {answer && <div aria-live="polite" className="mt-5 border-l-2 border-primary pl-4"><p className="mb-3 break-words text-sm font-semibold">{asked}</p><p data-testid="academic-answer" className="whitespace-pre-wrap break-words text-sm leading-7">{answer}</p></div>}
  </section>;
}