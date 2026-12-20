import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { SignInPrompt } from '@/components/campus/Forms';
import { StudyToolkit } from '@/components/campus/StudyToolkit';
import { useStudent } from '@/components/campus/AuthProvider';
import { Button } from '@/components/ui/button';
import { academicDepartments } from '@/lib/campus/academic/departments';
import { generatePractice } from '@/lib/campus/practice.functions';
import { ScoreShare } from '@/components/campus/ScoreShare';
import { Leaderboard } from '@/components/campus/Leaderboard';
import { Link } from '@tanstack/react-router';
import { readiness, topicBreakdown, weakTopics, type TopicStats, coachMessage, computeCgpa, examSeconds, grade, gradeInfo, nextPhase, PHASES, scorePractice, type PracticeQuestion } from '@/lib/campus/practice';
import { pdfToText } from '@/lib/campus/pdf-text';
import { supabase } from '@/integrations/supabase/client';
import { departmentIdFor } from '@/components/campus/AcademicAdviser';
import { deletePack, listPacks, queueAttempt, savePack, syncQueue, type OfflinePack } from '@/lib/campus/offline-practice';

export const Route = createFileRoute('/practice')({
  head: () => ({
    meta: [
      { title: 'Practice questions & mock exams — My Campulse' },
      { name: 'description', content: 'AI practice questions and timed CBT mock exams for OAU courses, with scores and full corrections.' },
      { property: 'og:title', content: 'Practice questions & mock exams — My Campulse' },
      { property: 'og:description', content: 'Drill your courses, sit timed mock tests and review every correction.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: PracticePage,
});

const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L'] as const;
type Mode = 'practice' | 'exam';
type Pace = 'cbt' | 'speed' | 'custom';
type Attempt = { id: string; course_code: string; percent: number; credit_units: number; created_at: string; phase: number; grade: string; topic_stats: TopicStats };
const codeKey = (t: string) => t.trim().toUpperCase().replace(/\s+/g, ' ');

function PracticePage() {
  const { user, ready } = useStudent();
  const [profile, setProfile] = useState<{ department: string; level: string } | null>(null);
  const gen = useServerFn(generatePractice);
  const [department, setDepartment] = useState<string>(academicDepartments[0]?.id ?? '');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('100L');
  const [topic, setTopic] = useState('');
  const [units, setUnits] = useState(3);
  const [count, setCount] = useState(10);
  const [mode, setMode] = useState<Mode>('practice');
  const [pace, setPace] = useState<Pace>('cbt');
  const [customMin, setCustomMin] = useState(30);
  const [notes, setNotes] = useState(''); const [notesName, setNotesName] = useState('');
  const [view, setView] = useState<'practice' | 'tools'>('practice');
  const [loading, setLoading] = useState(false);
  const [qs, setQs] = useState<PracticeQuestion[] | null>(null);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [current, setCurrent] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [left, setLeft] = useState(0);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [session, setSession] = useState<{ code: string; phase: number; stepUp: boolean; units: number; isRetake: boolean } | null>(null);
  const saved = useRef(false);
  const [packs, setPacks] = useState<OfflinePack[]>([]);
  const [online, setOnline] = useState(true);
  const [packing, setPacking] = useState(false);
  const refreshPacks = () => listPacks().then(setPacks).catch(() => {});
  const sync = async () => {
    if (!user || !navigator.onLine) return;
    const n = await syncQueue(async a => { const { error } = await supabase.from('practice_attempts').insert({ ...a, user_id: user.id, id: undefined } as never); return !error; }).catch(() => 0);
    if (n) { toast.success(`${n} offline test${n > 1 ? 's' : ''} synced to your mock CGPA.`); void loadAttempts(); }
  };
  useEffect(() => {
    void refreshPacks(); setOnline(navigator.onLine);
    const on = () => { setOnline(true); void sync(); }; const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    void sync();
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [user]);

  useEffect(() => {
    if (!profile) return;
    const id = departmentIdFor(profile.department); if (id) setDepartment(id);
    const lv = LEVELS.find(l => l === profile.level); if (lv) setLevel(lv);
  }, [profile]);

  const loadAttempts = async () => {
    const { data } = await supabase.from('practice_attempts').select('id,course_code,percent,credit_units,created_at,phase,grade,topic_stats').order('created_at', { ascending: false }).limit(500);
    setAttempts((data ?? []) as Attempt[]);
  };
  useEffect(() => {
    if (!user) return;
    void loadAttempts();
    void supabase.from('profiles').select('department,level').eq('id', user.id).maybeSingle().then(({ data }) => { if (data) setProfile(data); });
  }, [user]);

  const latestFor = (code: string) => attempts.find(a => codeKey(a.course_code) === codeKey(code));
  const upcoming = (code: string) => { const last = latestFor(code); return last ? nextPhase(last.phase, last.percent) : { phase: 1, stepUp: false }; };

  useEffect(() => {
    if (!qs || mode !== 'exam' || submitted) return;
    if (left <= 0) { setSubmitted(true); toast('Time up — your test was submitted.'); return; }
    const t = setTimeout(() => setLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [qs, mode, submitted, left]);

  useEffect(() => {
    if (!submitted || !qs || !session || session.isRetake || saved.current) return;
    saved.current = true;
    const r = scorePractice(qs, picks); const g = gradeInfo(r.percent);
    const row = { department, level, course_code: session.code, phase: session.phase, score: r.correct, total: r.total, percent: r.percent, grade: g.letter, grade_point: g.point, credit_units: session.units, topic_stats: topicBreakdown(qs, picks) };
    const keep = () => queueAttempt({ ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() }).then(() => toast('Saved on this phone — it will sync to your mock CGPA when you are back online.')).catch(() => toast.error('Your score could not be saved.'));
    if (!navigator.onLine) { void keep(); return; }
    void supabase.from('practice_attempts').insert({ ...row, user_id: user!.id })
      .then(({ error }) => { if (error) void keep(); else void loadAttempts(); });
  }, [submitted]);

  const totalSeconds = (n: number) => pace === 'custom' ? Math.max(1, customMin) * 60 : examSeconds(n, pace === 'speed' ? 30 : 60);
  const start = (list: PracticeQuestion[], isRetake: boolean, s = session) => {
    setQs(list); setPicks(list.map(() => null)); setRevealed(list.map(() => false));
    setCurrent(0); setSubmitted(false); setLeft(totalSeconds(list.length)); saved.current = false;
    if (s) setSession({ ...s, isRetake });
  };

  const generate = async (code = topic) => {
    if (code.trim().length < 2) { toast.error('Type a course code or topic, e.g. SOC 201 or Research methods.'); return; }
    const next = upcoming(code);
    setLoading(true);
    try {
      const res = await gen({ data: { department, level, topic: code, count, phase: next.phase, stepUp: next.stepUp, notes } });
      start(res.questions, false, { code: codeKey(code), phase: next.phase, stepUp: next.stepUp, units, isRetake: false });
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not prepare questions.'); }
    finally { setLoading(false); }
  };

  const downloadPack = async () => {
    if (topic.trim().length < 2) { toast.error('Type a course code first, e.g. SOC 201.'); return; }
    const next = upcoming(topic); setPacking(true);
    try {
      const res = await gen({ data: { department, level, topic, count, phase: next.phase, stepUp: next.stepUp, notes } });
      await savePack({ id: crypto.randomUUID(), code: codeKey(topic), department, level, phase: next.phase, units, questions: res.questions, savedAt: new Date().toISOString() });
      await refreshPacks(); toast.success('Offline pack saved. You can take it with no data.');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not download the pack.'); }
    finally { setPacking(false); }
  };
  const startPack = (p: OfflinePack) => {
    setDepartment(p.department); setLevel((LEVELS.find(l => l === p.level) ?? '100L')); setMode('exam');
    start(p.questions, false, { code: p.code, phase: p.phase, stepUp: false, units: p.units, isRetake: false });
    void deletePack(p.id).then(refreshPacks);
  };

  const onPdf = async (file?: File) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) { toast.error('Choose a PDF under 25 MB.'); return; }
    try { const text = await pdfToText(file); if (text.length < 50) { toast.error('No readable text found in this PDF (scanned pages are not supported yet).'); return; } setNotes(text); setNotesName(file.name); toast.success('Notes added — questions will come from them.'); }
    catch { toast.error('That PDF could not be read.'); }
  };

  if (!ready) return <Shell><p className="campus-container py-12 text-sm">Loading…</p></Shell>;
  if (!user) return <Shell><div className="campus-container max-w-3xl py-12"><h1 className="mb-6 text-3xl">Practice & mock exams</h1><SignInPrompt text="practise questions and sit mock exams" /></div></Shell>;

  const report = computeCgpa(attempts);
  const preview = topic.trim().length >= 2 ? upcoming(topic) : null;

  if (!qs) return <Shell><div className="campus-container max-w-2xl py-8">
    <h1 className="text-3xl">Practice & mock exams</h1>
    <div className="mt-4 mb-5 flex flex-wrap gap-2 border-b pb-3">
      <Button type="button" size="sm" variant={view === 'practice' ? 'default' : 'outline'} onClick={() => setView('practice')}>Practice & Mock CGPA</Button>
      <Button type="button" size="sm" variant={view === 'tools' ? 'default' : 'outline'} onClick={() => setView('tools')}>AI Study Tools</Button>
    </div>
    {view === 'tools' ? (
      <StudyToolkit initialTopic={topic} initialNotes={notes} initialNotesName={notesName} placeholder="e.g. SOC 201, CSC 201 Trees, Research methods" />
    ) : (<>
    {!online && <p className="mt-3 rounded-md border border-primary/40 bg-primary/5 p-3 text-sm font-semibold">You are offline (zero data mode). Take a downloaded pack below — your score syncs when you reconnect.</p>}
    {packs.length > 0 && <div className="mt-4 rounded-lg border bg-card p-4"><h2 className="text-lg">Offline packs on this phone</h2>
      <ul className="mt-2 grid gap-2">{packs.map(p => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{p.code} · {p.questions.length} questions · Phase {p.phase}</span><span className="flex gap-2"><Button size="sm" onClick={() => startPack(p)}>Start timed test</Button><Button size="sm" variant="ghost" onClick={() => void deletePack(p.id).then(refreshPacks)}>Remove</Button></span></li>)}</ul></div>}
    <p className="my-3 text-sm text-muted-foreground">Questions are AI-generated from your department's course outlines and your notes. Each test gets harder as you improve.</p>
    <div className="grid gap-3 rounded-lg border bg-card p-4">
      <label className="grid gap-1 text-sm">Department
        <select className="rounded-md border bg-background p-2" value={department} onChange={e => setDepartment(e.target.value)}>
          {academicDepartments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.faculty})</option>)}
        </select></label>
      <div className="grid grid-cols-3 gap-3">
        <label className="grid gap-1 text-sm">Level
          <select className="rounded-md border bg-background p-2" value={level} onChange={e => setLevel(e.target.value as typeof level)}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Questions
          <select className="rounded-md border bg-background p-2" value={count} onChange={e => setCount(Number(e.target.value))}>{[5, 10, 20, 30, 50, 100].map(n => <option key={n}>{n}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Units
          <select className="rounded-md border bg-background p-2" value={units} onChange={e => setUnits(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n}>{n}</option>)}</select></label>
      </div>
      <label className="grid gap-1 text-sm">Course code or topic
        <input className="rounded-md border bg-background p-2" placeholder="e.g. SOC 201" value={topic} onChange={e => setTopic(e.target.value)} maxLength={200} /></label>
      {preview && <p className="text-xs text-muted-foreground">Your next level for this course: <strong>Phase {preview.phase} — {PHASES[preview.phase - 1]!.name}</strong>{preview.stepUp ? ' (stepped up)' : ''}</p>}
      <label className="grid gap-1 text-sm">Your lecture notes or past questions (PDF, optional)
        <input type="file" accept="application/pdf" className="text-sm" onChange={e => void onPdf(e.target.files?.[0])} /></label>
      {notesName && <p className="text-xs">Using <strong>{notesName}</strong> <button type="button" className="underline" onClick={() => { setNotes(''); setNotesName(''); }}>remove</button></p>}
      <div className="grid grid-cols-2 gap-2">
        {(['practice', 'exam'] as Mode[]).map(m => <Button key={m} type="button" variant={mode === m ? 'default' : 'outline'} onClick={() => setMode(m)}>{m === 'practice' ? 'Practice (untimed)' : 'Timed test'}</Button>)}
      </div>
      {mode === 'exam' && <div className="grid gap-2 text-sm sm:grid-cols-3">
        {([['cbt', `OAU CBT (${count} min)`], ['speed', `Speed drill (${Math.ceil(count / 2)} min)`], ['custom', 'Set my own time']] as [Pace, string][]).map(([v, l]) => <Button key={v} type="button" size="sm" variant={pace === v ? 'default' : 'outline'} onClick={() => setPace(v)}>{l}</Button>)}
        {pace === 'custom' && <label className="flex items-center gap-2 sm:col-span-3">Minutes <input type="number" min={1} max={300} className="w-24 rounded-md border bg-background p-2" value={customMin} onChange={e => setCustomMin(Math.min(300, Math.max(1, Number(e.target.value) || 1)))} /></label>}
      </div>}
      <Button type="button" variant="outline" onClick={() => void downloadPack()} disabled={packing || !online}>{packing ? 'Downloading pack…' : 'Download as offline pack'}</Button>
      <Button onClick={() => void generate()} disabled={loading || !online}>{loading ? (count > 20 ? 'Preparing questions… (large tests take up to a minute)' : 'Preparing questions…') : 'Start'}</Button>
    </div>
    <section className="mt-8 rounded-lg border bg-card p-4">
      <h2 className="text-xl">My mock CGPA</h2>
      {report.courses.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Finish a test to start your projected CGPA. Each course's latest score counts.</p> : <>
        <p className="mt-2 text-4xl font-bold">{report.cgpa.toFixed(2)} <span className="text-base font-normal text-muted-foreground">/ 5.00 · {report.degreeClass}</span></p>
        <p className="text-xs text-muted-foreground">{report.tcu} units · {report.tqp} quality points</p>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-1">Course</th><th>Score</th><th>Grade</th><th>Units</th><th>Readiness</th><th></th></tr></thead>
          <tbody>{report.courses.map(c => <tr key={c.code} className="border-t"><td className="py-1">{c.code}</td><td>{c.percent}%</td><td>{c.letter} ({c.point})</td><td>{c.units}</td><td>{(() => { const r = readiness(attempts.filter(a => codeKey(a.course_code) === c.code)); return `${r.score}% · ${r.label}`; })()}</td><td><Button size="sm" variant="ghost" onClick={() => { setTopic(c.code); setUnits(c.units); window.scrollTo({ top: 0 }); }}>Retest</Button></td></tr>)}</tbody></table></div>
      </>}
    </section>
    {(() => { const weak = weakTopics(attempts.slice(0, 20).map(a => a.topic_stats ?? {})).slice(0, 6); return weak.length > 0 && <section className="mt-6 rounded-lg border bg-card p-4">
      <h2 className="text-xl">Your weak spots</h2>
      <p className="text-xs text-muted-foreground">Topics you scored under 50% on in your recent tests. Tap one to drill it.</p>
      <ul className="mt-2 grid gap-1 text-sm">{weak.map(w => <li key={w.topic}><button type="button" className="underline" onClick={() => { setTopic(w.topic); window.scrollTo({ top: 0 }); }}>{w.topic}</button> — {w.percent}%</li>)}</ul>
    </section>; })()}
    <p className="mt-6 text-sm">Short on time? <Link to="/flashcards" className="underline">Revise with 2-minute flashcards</Link>.</p>
    </>)}
  </div></Shell>;

  const result = scorePractice(qs, picks);
  if (submitted) return <Shell><div className="campus-container max-w-3xl py-8">
    <div className="rounded-lg border bg-card p-5 text-center">
      <p className="text-sm text-muted-foreground">Your score</p>
      <p className="text-5xl font-bold">{result.percent}%</p>
      <p className="mt-1">{result.correct} of {result.total} correct · {grade(result.percent)} · {gradeInfo(result.percent).point}.0 points</p>
      <p className="mx-auto mt-3 max-w-xl text-sm">{coachMessage(result.percent)}</p>
      {session && !session.isRetake && (() => { const n = nextPhase(session.phase, result.percent); return <p className="mt-2 text-xs text-muted-foreground">This was Phase {session.phase}. Next time: Phase {n.phase} — {PHASES[n.phase - 1]!.name}{n.stepUp ? ', a little harder' : ''}.</p>; })()}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {result.missed.length > 0 && <Button onClick={() => start(result.missed.map(i => qs[i]!), true)}>Retake missed ({result.missed.length})</Button>}
        <Button variant="outline" onClick={() => start(qs, true)}>Retake all</Button>
        <Button variant="outline" onClick={() => setQs(null)}>Back to setup</Button>
        {session && <Button disabled={loading} onClick={() => void generate(session.code)}>{loading ? 'Preparing…' : 'Next phase test'}</Button>}
      </div>
      {session && <div className="mt-3 flex justify-center"><ScoreShare course={session.code} percent={result.percent} letter={gradeInfo(result.percent).letter} /></div>}
    </div>
    {(() => { const tb = Object.entries(topicBreakdown(qs, picks)).sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total); return tb.length > 1 && <section className="mt-6 rounded-lg border bg-card p-4">
      <h2 className="text-lg">Topic by topic</h2>
      <ul className="mt-2 grid gap-1 text-sm">{tb.map(([t, v]) => { const pc = Math.round(v.right / v.total * 100); return <li key={t} className="flex justify-between"><span>{t}</span><span className={pc < 50 ? 'text-destructive font-semibold' : ''}>{v.right}/{v.total} · {pc}%{pc < 50 ? ' — revise this' : ''}</span></li>; })}</ul>
    </section>; })()}
    {session && !session.isRetake && <Leaderboard course={session.code} />}
    <h2 className="mt-8 mb-3 text-xl">Corrections</h2>
    <ol className="grid gap-4">{qs.map((q, i) => <li key={i} className="rounded-lg border p-4">
      <p className="font-medium">{i + 1}. {q.q}</p>
      <ul className="mt-2 grid gap-1 text-sm">{q.options.map((o, j) => <li key={j} className={j === q.answer ? 'font-semibold text-success' : j === picks[i] ? 'text-destructive line-through' : ''}>{String.fromCharCode(65 + j)}. {o}{j === q.answer ? ' ✓' : j === picks[i] ? ' (your answer)' : ''}</li>)}</ul>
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
        const cls = shown ? (j === q.answer ? 'border-success bg-success/15 text-success font-semibold' : j === picks[current] ? 'border-destructive bg-destructive/15 text-destructive' : '') : picks[current] === j ? 'border-primary bg-primary/10' : '';
        return <button key={j} type="button" onClick={() => pick(j)} className={`rounded-md border p-3 text-left text-sm ${cls}`}>{String.fromCharCode(65 + j)}. {o}</button>;
      })}</div>
      {shown && <p className="mt-3 text-sm"><strong className={picks[current] === q.answer ? 'text-success' : 'text-destructive'}>{picks[current] === q.answer ? 'Correct.' : 'Not quite.'}</strong> {q.explanation}</p>}
      {mode === 'practice' && !shown && <Button className="mt-3" variant="outline" disabled={picks[current] === null} onClick={() => setRevealed(r => r.map((v, i) => i === current || v))}>Check answer</Button>}
    </div>
    <div className="mt-4 flex flex-wrap gap-1">{qs.map((_, i) => <button key={i} type="button" onClick={() => setCurrent(i)} className={`size-8 rounded border text-xs ${i === current ? 'border-primary font-bold' : ''} ${picks[i] !== null ? 'bg-muted' : ''}`}>{i + 1}</button>)}</div>
    <div className="mt-4 flex justify-between gap-2">
      <Button variant="outline" disabled={current === 0} onClick={() => setCurrent(c => c - 1)}>Previous</Button>
      {current < qs.length - 1 ? <Button onClick={() => setCurrent(c => c + 1)}>Next</Button> : <Button onClick={() => setSubmitted(true)}>Submit</Button>}
    </div>
  </div></Shell>;
}
