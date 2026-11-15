import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { academicDepartments } from '@/lib/campus/academic/departments';
import { departmentIdFor } from '@/components/campus/AcademicAdviser';
import { generatePractice } from '@/lib/campus/practice.functions';
import { modeLabel, parseQuestions, type AssessmentMode, type AssessmentQuestion } from '@/lib/campus/assessments';

const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L'] as const;
type Row = { id: string; course_code: string; title: string; mode: string; duration_minutes: number; starts_at: string | null; ends_at: string | null; published: boolean; questions: unknown };
type Sub = { student_name: string; score: number; total: number; percent: number; grade: string; started_at: string; submitted_at: string | null };
const input = 'rounded-md border bg-background p-2 text-sm';
const toIso = (v: string) => (v ? new Date(v).toISOString() : null);
const fmt = (v: string | null) => (v ? new Date(v).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '');

export function AssessmentDesk({ userId, authorName }: { userId: string; authorName: string }) {
  const gen = useServerFn(generatePractice);
  const [f, setF] = useState({ course: '', title: '', department: '', level: '100L' as (typeof LEVELS)[number], mode: 'flexible' as AssessmentMode, minutes: 30, starts: '', ends: '', show: true, text: '' });
  const [aiQs, setAiQs] = useState<AssessmentQuestion[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [subs, setSubs] = useState<Sub[]>([]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF(s => ({ ...s, [k]: v }));

  const load = () => supabase.from('lecturer_assessments').select('id,course_code,title,mode,duration_minutes,starts_at,ends_at,published,questions').eq('author_id', userId).order('created_at', { ascending: false }).then(({ data }) => setRows((data ?? []) as Row[]));
  useEffect(() => { void load(); }, [userId]);

  const parsed = parseQuestions(f.text);
  const questions = aiQs ?? parsed.questions;

  const draftAi = async () => {
    const dep = departmentIdFor(f.department);
    if (!dep) { toast.error('AI drafts need a department that has a handbook. You can still paste your own questions.'); return; }
    if (f.course.trim().length < 2) { toast.error('Enter the course code first.'); return; }
    setBusy(true);
    try { const r = await gen({ data: { department: dep, level: f.level, topic: f.course, count: 20, phase: 2, stepUp: false, notes: '' } }); setAiQs(r.questions.map(q => ({ q: q.q, options: q.options, answer: q.answer, explanation: q.explanation }))); toast.success(`${r.questions.length} draft questions ready — review them below.`); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not draft questions.'); } finally { setBusy(false); }
  };

  const save = async (publish: boolean) => {
    if (!questions.length) { toast.error('Add at least one question.'); return; }
    if (f.mode !== 'flexible' && (!f.starts || !f.ends)) { toast.error('Set the start and end time.'); return; }
    const minutes = f.mode === 'live' ? Math.max(1, Math.round((Date.parse(f.ends) - Date.parse(f.starts)) / 60000)) : f.minutes;
    setBusy(true);
    const { error } = await supabase.from('lecturer_assessments').insert({ author_id: userId, author_name: authorName, course_code: f.course.trim().toUpperCase(), title: f.title.trim(), department: f.department.trim(), level: f.level, mode: f.mode, duration_minutes: minutes, starts_at: toIso(f.starts), ends_at: toIso(f.ends), show_results: f.show, published: publish, questions });
    setBusy(false);
    if (error) { toast.error(error.message.includes('check') ? 'Check the course code and title (title needs 3+ letters).' : error.message); return; }
    toast.success(publish ? 'Published — your students can see it now.' : 'Saved as draft.');
    setF(s => ({ ...s, title: '', text: '' })); setAiQs(null); void load();
  };

  const showSubs = async (id: string) => {
    if (open === id) { setOpen(null); return; }
    const { data } = await supabase.from('assessment_submissions').select('student_name,score,total,percent,grade,started_at,submitted_at').eq('assessment_id', id).order('percent', { ascending: false });
    setSubs((data ?? []) as Sub[]); setOpen(id);
  };
  const csv = (r: Row) => {
    const lines = [['Student', 'Score', 'Total', 'Percent', 'Grade', 'Started', 'Submitted'], ...subs.map(s => [s.student_name, s.score, s.total, s.percent, s.grade || 'Not submitted', s.started_at, s.submitted_at ?? ''])];
    const blob = new Blob([lines.map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${r.course_code}-${r.title}.csv`.replace(/\s+/g, '_'); a.click();
  };

  return <div className="grid gap-6">
    <div className="grid gap-3 rounded-lg border bg-card p-4">
      <h3 className="font-bold">Set a new test or exam</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className={input} placeholder="Course code, e.g. SOC 201" value={f.course} onChange={e => set('course', e.target.value)} />
        <input className={input} placeholder="Title, e.g. Test 1" value={f.title} onChange={e => set('title', e.target.value)} />
        <input className={input} list="assess-depts" placeholder="Department" value={f.department} onChange={e => set('department', e.target.value)} />
        <datalist id="assess-depts">{academicDepartments.map(d => <option key={d.id} value={d.name} />)}</datalist>
        <select className={input} value={f.level} onChange={e => set('level', e.target.value as (typeof LEVELS)[number])}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select>
      </div>
      <div className="flex flex-wrap gap-2">{([['flexible', 'Any time (fixed minutes)'], ['window', 'Time window'], ['live', 'Live (everyone together)']] as [AssessmentMode, string][]).map(([m, l]) => <Button key={m} type="button" size="sm" variant={f.mode === m ? 'default' : 'outline'} onClick={() => set('mode', m)}>{l}</Button>)}</div>
      <div className="grid gap-3 sm:grid-cols-3">
        {f.mode !== 'live' && <label className="grid gap-1 text-sm">Minutes per student<input type="number" min={1} max={600} className={input} value={f.minutes} onChange={e => set('minutes', Number(e.target.value) || 1)} /></label>}
        {f.mode !== 'flexible' && <><label className="grid gap-1 text-sm">{f.mode === 'live' ? 'Starts' : 'Opens'}<input type="datetime-local" className={input} value={f.starts} onChange={e => set('starts', e.target.value)} /></label>
          <label className="grid gap-1 text-sm">{f.mode === 'live' ? 'Ends' : 'Closes'}<input type="datetime-local" className={input} value={f.ends} onChange={e => set('ends', e.target.value)} /></label></>}
      </div>
      <p className="text-xs text-muted-foreground">{f.mode === 'flexible' ? 'Students start whenever they are free and get the set minutes. One attempt only.' : f.mode === 'window' ? 'Students can start any time inside the window and get the set minutes (cut short at closing time). One attempt only.' : 'Everyone writes at the same time; the test closes for all at the end time.'}</p>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.show} onChange={e => set('show', e.target.checked)} />Show students their score and corrections after submitting</label>
      {aiQs ? <div className="rounded-md border p-3 text-sm"><p className="font-semibold">{aiQs.length} AI-drafted questions</p>
        <ol className="mt-2 max-h-72 list-decimal space-y-2 overflow-auto pl-5">{aiQs.map((q, i) => <li key={i}>{q.q}<br /><span className="text-muted-foreground">Answer: {q.options[q.answer]}</span> <button className="text-xs text-destructive underline" onClick={() => setAiQs(a => a!.filter((_, j) => j !== i))}>remove</button></li>)}</ol>
        <Button size="sm" variant="ghost" onClick={() => setAiQs(null)}>Discard AI drafts</Button></div>
        : <label className="grid gap-1 text-sm">Questions — leave a blank line between questions, put * before the correct option
          <textarea rows={8} className={input} placeholder={'1. What is a norm?\nA) A law\n*B) A shared rule of behaviour\nC) A tribe\n\n2. ...'} value={f.text} onChange={e => set('text', e.target.value)} />
          <span className="text-xs text-muted-foreground">{parsed.questions.length} question(s) ready{parsed.errors.length ? ` · ${parsed.errors[0]}` : ''}</span></label>}
      <div className="flex flex-wrap gap-2">
        {!aiQs && <Button type="button" variant="outline" disabled={busy} onClick={() => void draftAi()}>{busy ? 'Working…' : 'Draft 20 questions with AI'}</Button>}
        <Button type="button" variant="outline" disabled={busy} onClick={() => void save(false)}>Save draft</Button>
        <Button type="button" disabled={busy} onClick={() => void save(true)}>Publish to students</Button>
      </div>
    </div>
    <div className="grid gap-3">
      <h3 className="font-bold">Your tests & gradebook</h3>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No tests yet.</p>}
      {rows.map(r => <div key={r.id} className="rounded-lg border p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0"><p className="font-semibold break-words">{r.course_code} · {r.title} {!r.published && <span className="text-muted-foreground">(draft)</span>}</p>
            <p className="text-xs text-muted-foreground">{Array.isArray(r.questions) ? r.questions.length : 0} questions · {modeLabel(r.mode as AssessmentMode, r.duration_minutes)}{r.starts_at ? ` · ${fmt(r.starts_at)} – ${fmt(r.ends_at)}` : ''}</p></div>
          <div className="flex gap-2">
            {!r.published && <Button size="sm" onClick={() => void supabase.from('lecturer_assessments').update({ published: true }).eq('id', r.id).then(load)}>Publish</Button>}
            <Button size="sm" variant="outline" onClick={() => void showSubs(r.id)}>{open === r.id ? 'Hide scores' : 'Scores'}</Button>
            <Button size="sm" variant="ghost" onClick={() => { if (confirm('Delete this test and all its scores?')) void supabase.from('lecturer_assessments').delete().eq('id', r.id).then(load); }}>Delete</Button>
          </div>
        </div>
        {open === r.id && <div className="mt-3 overflow-x-auto">
          {subs.length === 0 ? <p className="text-muted-foreground">No student has started yet.</p> : <>
            <p className="mb-2">{subs.filter(s => s.submitted_at).length} submitted · class average {Math.round(subs.reduce((t, s) => t + s.percent, 0) / subs.length)}% <Button size="sm" variant="link" onClick={() => csv(r)}>Download CSV</Button></p>
            <table className="w-full text-left"><thead><tr className="text-xs text-muted-foreground"><th>Student</th><th>Score</th><th>%</th><th>Grade</th><th>Submitted</th></tr></thead>
              <tbody>{subs.map((s, i) => <tr key={i} className="border-t"><td className="py-1">{s.student_name || 'Student'}</td><td>{s.score}/{s.total}</td><td>{s.percent}%</td><td>{s.grade || '—'}</td><td>{s.submitted_at ? fmt(s.submitted_at) : 'In progress / timed out'}</td></tr>)}</tbody></table></>}
        </div>}
      </div>)}
    </div>
  </div>;
}
