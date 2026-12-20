import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { SignInPrompt } from '@/components/campus/Forms';
import { useStudent } from '@/components/campus/AuthProvider';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { academicDepartments } from '@/lib/campus/academic/departments';
import { departmentIdFor } from '@/components/campus/AcademicAdviser';
import { generatePractice } from '@/lib/campus/practice.functions';
import { fetchPastJambQuestions } from '@/lib/campus/jamb.functions';
import { ALEVEL_SUBJECTS, EXAM_TRACKS, JAMB_SUBJECTS, type ExamTrack } from '@/lib/campus/jamb';
import { parseQuestions } from '@/lib/campus/assessments';

export const Route = createFileRoute('/battle')({
  validateSearch: (s: Record<string, unknown>): { code?: string } => (typeof s['code'] === 'string' ? { code: s['code'] } : {}),
  head: () => ({
    meta: [
      { title: 'Campus Battle — live group quiz rooms | My Campulse' },
      { name: 'description', content: 'Challenge your coursemates to a live quiz battle. Fastest correct answers win the podium.' },
      { property: 'og:title', content: 'Campus Battle — live group quiz on My Campulse' },
      { property: 'og:description', content: 'Join with a room code and battle your coursemates question by question.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: BattlePage,
});

const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L'] as const;
type Player = { name: string; score: number; streak: number; correct: number; is_me: boolean };
type State = { id: string; code: string; course_code: string; host_name: string; is_host: boolean; status: 'waiting' | 'live' | 'done'; seconds: number; count: number; index: number; round_started_at: string | null; server_now: string; reveal: boolean;
  question: { q: string; options: string[]; answer: number | null; explanation: string | null } | null; me: { answers: Record<string, number>; score: number; streak: number } | null;
  review: { q: string; options: string[]; answer: number; explanation?: string }[] | null; players: Player[] };

function BattlePage() {
  const { user, ready } = useStudent();
  const { code } = Route.useSearch();
  const navigate = useNavigate();
  const gen = useServerFn(generatePractice);
  const fetchJamb = useServerFn(fetchPastJambQuestions);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [st, setSt] = useState<State | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [battleKind, setBattleKind] = useState<'course' | 'jamb'>('course');
  const [jambTrack, setJambTrack] = useState<ExamTrack>('utme');
  const [jambSubject, setJambSubject] = useState<string>('Use of English');
  const [f, setF] = useState({ department: (academicDepartments[0]?.id ?? '') as string, level: '100L' as (typeof LEVELS)[number], course: '', count: 10, seconds: 20 });
  const [source, setSource] = useState<'ai' | 'own'>('ai');
  const [pasted, setPasted] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const offset = useRef(0);

  useEffect(() => {
    if (!user) return;
    void supabase.from('profiles').select('department,level').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (!data) return;
      if (data.level === 'Jambite' || data.level === 'Aspirant') {
        setBattleKind('jamb');
        if (data.level === 'Aspirant') setJambTrack('post-utme');
        return;
      }
      const id = departmentIdFor(data.department); const lv = LEVELS.find(l => l === data.level);
      setF(s => ({ ...s, department: id || s.department, level: lv ?? s.level }));
    });
  }, [user]);

  const join = async (c: string) => {
    const { data, error } = await supabase.rpc('join_quiz_room', { _code: c });
    if (error) { toast.error(error.message); return; }
    setRoomId(data as string);
    if (code !== c.toUpperCase()) void navigate({ to: '/battle', search: { code: c.toUpperCase() }, replace: true });
  };
  useEffect(() => { if (user && code && !roomId) void join(code); }, [user, code]);

  const refresh = async (id = roomId) => {
    if (!id) return;
    const { data, error } = await supabase.rpc('quiz_state', { _room: id });
    if (error) return;
    const s = data as unknown as State; offset.current = Date.parse(s.server_now) - Date.now(); setSt(s);
  };
  useEffect(() => {
    if (!roomId) return; void refresh(roomId);
    const ch = supabase.channel(`quiz-${roomId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quiz_rooms', filter: `id=eq.${roomId}` }, () => void refresh(roomId))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quiz_players', filter: `room_id=eq.${roomId}` }, () => void refresh(roomId))
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [roomId]);

  useEffect(() => {
    if (!st || st.status !== 'live' || !st.round_started_at || st.reveal) return;
    const end = Date.parse(st.round_started_at) + st.seconds * 1000;
    const tick = () => { const s = Math.max(0, Math.ceil((end - (Date.now() + offset.current)) / 1000)); setLeft(s); if (s === 0) void refresh(); };
    tick(); const t = setInterval(tick, 500); return () => clearInterval(t);
  }, [st?.index, st?.status, st?.reveal]);

  const create = async () => {
    if (battleKind === 'course' && source !== 'own' && f.course.trim().length < 2) {
      toast.error('Type a course code or topic, e.g. SOC 201.');
      return;
    }
    setBusy(true);
    try {
      let qs: { q: string; options: string[]; answer: number; explanation?: string }[];
      let roomTitle = f.course;
      if (source === 'own') {
        const { questions, errors } = parseQuestions(pasted);
        if (errors.length) throw new Error(errors[0]);
        if (questions.length < 1) throw new Error('Paste at least one question.');
        qs = questions.map(q => ({ q: q.q, options: q.options, answer: q.answer, explanation: '' }));
        if (battleKind === 'jamb') roomTitle = `${EXAM_TRACKS.find(t => t.id === jambTrack)?.shortLabel ?? 'JAMB'}: ${jambSubject}`;
      } else if (battleKind === 'jamb') {
        const trackLabel = EXAM_TRACKS.find(t => t.id === jambTrack)?.shortLabel ?? 'UTME';
        roomTitle = `${trackLabel}: ${jambSubject}`;
        const r = await fetchJamb({
          data: {
            subjects: [jambSubject],
            countPerSubject: f.count,
            official180: false,
            examTrack: jambTrack,
            year: null,
            topic: f.course.trim(),
          },
        });
        qs = r.questions.slice(0, f.count).map(q => ({ q: q.q, options: q.options, answer: q.answer, explanation: q.explanation }));
      } else {
        const r = await gen({ data: { department: f.department, level: f.level, topic: f.course, count: f.count, phase: 2, stepUp: false, notes: '' } });
        qs = r.questions.map(q => ({ q: q.q, options: q.options, answer: q.answer, explanation: q.explanation }));
      }
      const { data, error } = await supabase.rpc('create_quiz_room', { _course: roomTitle, _seconds: f.seconds, _questions: qs });
      if (error) throw new Error(error.message);
      const d = data as { id: string; code: string }; setRoomId(d.id); void navigate({ to: '/battle', search: { code: d.code }, replace: true });
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not create the room.'); } finally { setBusy(false); }
  };
  const advance = async () => { const { error } = await supabase.rpc('quiz_advance', { _room: roomId! }); if (error) toast.error(error.message); else void refresh(); };
  const answer = async (i: number) => {
    if (!st) return;
    const { data, error } = await supabase.rpc('quiz_answer', { _room: st.id, _index: st.index, _pick: i });
    if (error) { toast.error(error.message); return; }
    const pts = (data as { points: number }).points; if (pts) toast.success(`+${pts} points`); void refresh();
  };
  const invite = () => {
    if (!st) return; const url = `${window.location.origin}/battle?code=${st.code}`;
    const text = `⚔️ ${st.course_code} quiz battle on My Campulse! Join with code ${st.code}: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const downloadCsv = () => {
    if (!st) return;
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [['Rank', 'Name', 'Points', 'Correct', 'Of', 'Streak'], ...st.players.map((p, i) => [i + 1, p.name, p.score, p.correct, st.count, p.streak])];
    const blob = new Blob([rows.map(r => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${st.course_code}-battle-${st.code}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  if (!ready) return <Shell><p className="campus-container py-12 text-sm">Loading…</p></Shell>;
  if (!user) return <Shell><div className="campus-container max-w-3xl py-12"><h1 className="mb-6 text-3xl">Campus Battle</h1><SignInPrompt text="join live quiz battles with your coursemates" /></div></Shell>;

  const Board = ({ list }: { list: Player[] }) => <ol className="grid gap-1">{list.map((p, i) => <li key={i} className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${p.is_me ? 'border-primary bg-primary/5' : ''}`}><span className="min-w-0 truncate">{i + 1}. {p.name}{p.streak >= 2 ? ` · 🔥${p.streak}` : ''}</span><span className="font-mono font-bold">{p.score}</span></li>)}</ol>;

  if (!st) return <Shell><div className="campus-container max-w-2xl py-8">
    <h1 className="text-3xl">Campus Battle</h1>
    <p className="mt-2 text-sm text-muted-foreground">Live quiz rooms for your class. Everyone sees the same question at the same time — fastest correct answers score the most.</p>
    <div className="mt-6 grid gap-3 rounded-lg border bg-card p-4"><h2 className="text-lg">Join a battle</h2>
      <div className="flex gap-2"><input className="min-w-0 flex-1 rounded-md border bg-background p-2 uppercase tracking-widest" maxLength={6} placeholder="ROOM CODE" value={joinCode} onChange={e => setJoinCode(e.target.value)} /><Button onClick={() => void join(joinCode)} disabled={joinCode.trim().length < 6}>Join</Button></div></div>
    <div className="mt-6 grid gap-3 rounded-lg border bg-card p-4"><h2 className="text-lg">Host a new battle</h2>
      <div className="flex flex-wrap gap-2 text-sm">
        <Button size="sm" type="button" variant={battleKind === 'course' ? 'default' : 'outline'} onClick={() => setBattleKind('course')}>University Course</Button>
        <Button size="sm" type="button" variant={battleKind === 'jamb' ? 'default' : 'outline'} onClick={() => setBattleKind('jamb')}>JAMB / Post-UTME / DE</Button>
      </div>
      {battleKind === 'jamb' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <select className="rounded-md border bg-background p-2 text-sm" value={jambTrack} onChange={e => {
            const next = e.target.value as ExamTrack;
            setJambTrack(next);
            if ((next === 'jupeb' || next === 'ijmb' || next === 'alevel') && jambSubject === 'Use of English') setJambSubject('Mathematics');
          }}>{EXAM_TRACKS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
          <select className="rounded-md border bg-background p-2 text-sm" value={jambSubject} onChange={e => setJambSubject(e.target.value)}>
            {(jambTrack === 'jupeb' || jambTrack === 'ijmb' || jambTrack === 'alevel' ? ALEVEL_SUBJECTS : JAMB_SUBJECTS.map(s => s.name)).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input className="rounded-md border bg-background p-2 text-sm sm:col-span-2" placeholder="Optional topic (e.g. Concord, Calculus, Organic Chemistry)" value={f.course} onChange={e => setF({ ...f, course: e.target.value })} />
        </div>
      ) : (
        <>
          <select className="rounded-md border bg-background p-2 text-sm" value={f.department} onChange={e => setF({ ...f, department: e.target.value })}>{academicDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <div className="grid grid-cols-2 gap-2">
            <select className="rounded-md border bg-background p-2 text-sm" value={f.level} onChange={e => setF({ ...f, level: e.target.value as (typeof LEVELS)[number] })}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select>
            <input className="rounded-md border bg-background p-2 text-sm" placeholder="Course, e.g. SOC 201" value={f.course} onChange={e => setF({ ...f, course: e.target.value })} />
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-2 text-sm">Questions from: <Button size="sm" type="button" variant={source === 'ai' ? 'default' : 'outline'} onClick={() => setSource('ai')}>AI</Button><Button size="sm" type="button" variant={source === 'own' ? 'default' : 'outline'} onClick={() => setSource('own')}>My own questions</Button></div>
      {source === 'own' ? <><textarea className="min-h-40 rounded-md border bg-background p-2 font-mono text-xs" placeholder={'What is culture?\nA) Weather\n*B) Shared way of life\nC) Money\n\n(blank line between questions, * marks the right answer)'} value={pasted} onChange={e => setPasted(e.target.value)} /><p className="text-xs text-muted-foreground">{parseQuestions(pasted).questions.length} questions ready</p></> :
      <div className="flex flex-wrap gap-2 text-sm">Questions: {[5, 10, 20].map(n => <Button key={n} size="sm" type="button" variant={f.count === n ? 'default' : 'outline'} onClick={() => setF({ ...f, count: n })}>{n}</Button>)}</div>}
      <div className="flex flex-wrap gap-2 text-sm">Seconds each: {[15, 20, 30, 45].map(n => <Button key={n} size="sm" type="button" variant={f.seconds === n ? 'default' : 'outline'} onClick={() => setF({ ...f, seconds: n })}>{n}s</Button>)}</div>
      <p className="text-xs text-muted-foreground">As host you run the battle and see the questions, so you don't score.</p>
      <Button onClick={() => void create()} disabled={busy}>{busy ? 'Preparing questions…' : 'Create room'}</Button>
    </div>
  </div></Shell>;

  return <Shell><div className="campus-container max-w-2xl py-6">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase text-primary">{st.course_code} battle · host {st.host_name || 'Student'}</p><p className="font-mono text-2xl font-bold tracking-widest">{st.code}</p></div>
      <Button variant="outline" size="sm" onClick={invite}>Invite on WhatsApp</Button></div>

    {st.status === 'waiting' && <div className="mt-6 grid gap-3">
      <p className="text-sm">{st.players.length} player{st.players.length === 1 ? '' : 's'} in the lobby · {st.count} questions · {st.seconds}s each</p>
      <Board list={st.players} />
      {st.is_host ? <Button onClick={() => void advance()} disabled={st.players.length === 0}>Start battle</Button> : <p className="text-sm text-muted-foreground">Waiting for the host to start…</p>}
    </div>}

    {st.status === 'live' && st.question && <div className="mt-6">
      <div className="flex justify-between text-sm"><span>Question {st.index + 1} of {st.count}</span><span className={`font-mono text-lg font-bold ${!st.reveal && left <= 5 ? 'text-destructive' : ''}`}>{st.reveal ? 'Time!' : `${left}s`}</span></div>
      <h2 className="mt-2 text-xl break-words">{st.question.q}</h2>
      <div className="mt-3 grid gap-2">{st.question.options.map((o, i) => {
        const mine = st.me?.answers[String(st.index)]; const picked = mine === i; const correct = st.reveal && st.question!.answer === i;
        return <button key={i} disabled={st.is_host || mine !== undefined || st.reveal} onClick={() => void answer(i)}
          className={`rounded-md border p-3 text-left text-sm ${correct ? 'border-success bg-success/15 text-success font-semibold' : picked ? (st.reveal ? 'border-destructive bg-destructive/15 text-destructive' : 'border-primary bg-primary/10') : ''}`}>{String.fromCharCode(65 + i)}. {o}</button>;
      })}</div>
      {st.reveal && st.question.explanation && <p className="mt-3 text-sm text-muted-foreground">{st.question.explanation}</p>}
      {st.reveal && <div className="mt-5"><h3 className="mb-2 text-sm font-bold">Leaderboard</h3><Board list={st.players.slice(0, 10)} /></div>}
      {st.is_host && <Button className="mt-4" disabled={!st.reveal} onClick={() => void advance()}>{st.index + 1 >= st.count ? 'Show podium' : 'Next question'}</Button>}
    </div>}

    {st.status === 'done' && <div className="mt-6 grid gap-4">
      <h2 className="text-2xl">🏆 Final podium</h2>
      <div className="grid grid-cols-3 items-end gap-2 text-center text-sm">{[1, 0, 2].map(i => { const p = st.players[i]; return <div key={i} className={`rounded-t-md bg-primary/10 p-2 ${i === 0 ? 'h-32' : i === 1 ? 'h-24' : 'h-20'}`}>{p ? <><p className="text-lg">{['🥇', '🥈', '🥉'][i]}</p><p className="truncate font-semibold">{p.name}</p><p className="font-mono">{p.score}</p></> : null}</div>; })}</div>
      <Board list={st.players} />
      {st.is_host && <Button variant="outline" onClick={downloadCsv}>Download scores (CSV)</Button>}
      {st.review && <details className="rounded-md border p-3 text-sm"><summary className="cursor-pointer font-semibold">Review all questions</summary>
        <ol className="mt-2 list-decimal space-y-2 pl-5">{st.review.map((q, i) => { const p = st.me?.answers[String(i)]; return <li key={i}><p className="break-words">{q.q}</p><p className={p === q.answer ? 'text-success' : 'text-destructive'}>Answer: {q.options[q.answer]}{p !== undefined && p !== q.answer ? ` · you chose ${q.options[p]}` : ''}</p></li>; })}</ol></details>}
      <Button variant="outline" onClick={() => { setSt(null); setRoomId(null); void navigate({ to: '/battle', search: {}, replace: true }); }}>New battle</Button>
    </div>}
  </div></Shell>;
}
