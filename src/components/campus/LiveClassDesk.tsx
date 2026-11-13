import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { CalendarClock, Check, Download, ExternalLink, MessageCircle, Play, Plus, Radio, Square, Trash2, Users, Video } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AudiencePicker } from '@/components/campus/LecturerDesk';
import {
  attendanceStatus,
  attendanceStatusLabel,
  canAttendLiveSession,
  canTransitionLiveSession,
  formatLiveSessionDate,
  liveElapsedLabel,
  liveSessionStatusLabel,
  toDateTimeLocal,
  type LiveSession,
  type LiveSessionAttendance,
  type LiveSessionQuestion,
  type LiveSessionStatus,
} from '@/lib/campus/live-sessions';

function SessionBadge({ status }: { status: LiveSessionStatus }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${status === 'live' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>{status === 'live' && <Radio className="size-3" />}{liveSessionStatusLabel(status)}</span>;
}

function LiveSessionComposer({ userId, open, onOpenChange, onCreated }: { userId: string; open: boolean; onOpenChange: (open: boolean) => void; onCreated: (id: string) => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState(() => toDateTimeLocal(new Date(Date.now() + 60 * 60 * 1000)));
  const { data: classes = [] } = useQuery({
    queryKey: ['live-class-templates', userId],
    queryFn: async () => {
      const { data, error } = await supabase.from('timetable_entries').select('course_code,title').eq('owner_id', userId).eq('scope', 'class');
      if (error) throw error;
      return data ?? [];
    },
  });
  const templates = useMemo(() => [...new Map(classes.map((c) => [c.course_code, c])).values()], [classes]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime())) { toast.error('Choose a valid date and time.'); return; }
    let extra: string[] = [];
    try { extra = JSON.parse(String(f.get('live_extra') || '[]')) as string[]; } catch { extra = []; }
    setBusy(true);
    const { data, error } = await supabase.from('live_sessions').insert({
      lecturer_id: userId,
      course_code: courseCode.trim().toUpperCase(),
      title: title.trim(),
      scheduled_at: when.toISOString(),
      faculty: String(f.get('live_faculty') || ''),
      department: String(f.get('live_department') || ''),
      level: String(f.get('live_level') || ''),
      extra_departments: extra.slice(0, 40),
      attendance_enabled: f.get('attendance_enabled') === 'on',
      attendance_min_minutes: Number(f.get('min_minutes') || 0),
      attendance_late_after_minutes: Number(f.get('late_after') || 0),
      attendance_late_policy: String(f.get('late_policy') || 'mark_late'),
    }).select('id').single();
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Live class scheduled.');
    await qc.invalidateQueries({ queryKey: ['live-sessions', userId] });
    onCreated(data.id);
    onOpenChange(false);
    setCourseCode(''); setTitle('');
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Schedule a live class</DialogTitle>
        <DialogDescription>Set the course and audience now. Starting the class opens attendance and student questions.</DialogDescription>
      </DialogHeader>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
        {templates.length > 0 && <label className="text-xs font-semibold sm:col-span-2">Start from your teaching schedule
          <select className="field mt-2" defaultValue="" onChange={(e) => {
            const chosen = templates.find((c) => c.course_code === e.target.value);
            if (chosen) { setCourseCode(chosen.course_code); setTitle(chosen.title ? `${chosen.title} — Live lecture` : `${chosen.course_code} Live lecture`); }
          }}><option value="">Choose a course (optional)</option>{templates.map((c) => <option key={c.course_code} value={c.course_code}>{c.course_code}{c.title ? ` — ${c.title}` : ''}</option>)}</select>
        </label>}
        <label className="text-xs font-semibold">Course code<input className="field mt-2" required maxLength={20} value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSC 201" /></label>
        <label className="text-xs font-semibold">Class title<input className="field mt-2" required minLength={3} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Week 3: Data structures" /></label>
        <label className="text-xs font-semibold sm:col-span-2">Date and time<input className="field mt-2" type="datetime-local" required value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /></label>
        <AudiencePicker prefix="live_" userId={userId} />
        <label className="flex items-center gap-2 rounded-md border border-border p-3 text-sm sm:col-span-2"><input name="attendance_enabled" type="checkbox" defaultChecked />Record student attendance during this class</label>
        <AttendanceRuleFields />
        <p className="rounded-md bg-secondary p-3 text-xs text-muted-foreground sm:col-span-2">Video streaming is a separate connection. This panel already manages the class, attendance and Q&A without claiming that a camera stream is live.</p>
        <div className="sm:col-span-2"><Button disabled={busy}>{busy ? 'Scheduling…' : 'Schedule live class'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}

function AttendanceRuleFields({ session, onSaved }: { session?: LiveSession; onSaved?: () => void }) {
  const save = async (patch: Partial<LiveSession>) => {
    if (!session) return;
    const { error } = await supabase.from('live_sessions').update(patch).eq('id', session.id);
    if (error) toast.error(error.message); else { toast.success('Attendance rule saved.'); onSaved?.(); }
  };
  const minOptions = [0, 15, 30, 45, 60];
  const lateOptions = [0, 5, 10, 15, 20, 30];
  return <div className="grid gap-3 rounded-md border border-border p-3 sm:col-span-2 sm:grid-cols-3">
    <label className="text-xs font-semibold">Minimum time in class
      <select name="min_minutes" className="field mt-2" defaultValue={session?.attendance_min_minutes ?? 0} onChange={session ? (e) => void save({ attendance_min_minutes: Number(e.target.value) }) : undefined}>
        {minOptions.map((m) => <option key={m} value={m}>{m ? `At least ${m} minutes` : 'Any time counts'}</option>)}
      </select>
    </label>
    <label className="text-xs font-semibold">Late after
      <select name="late_after" className="field mt-2" defaultValue={session?.attendance_late_after_minutes ?? 0} onChange={session ? (e) => void save({ attendance_late_after_minutes: Number(e.target.value) }) : undefined}>
        {lateOptions.map((m) => <option key={m} value={m}>{m ? `${m} minutes after start` : 'No late rule'}</option>)}
      </select>
    </label>
    <label className="text-xs font-semibold">Late students
      <select name="late_policy" className="field mt-2" defaultValue={session?.attendance_late_policy ?? 'mark_late'} onChange={session ? (e) => void save({ attendance_late_policy: e.target.value }) : undefined}>
        <option value="mark_late">Can join, marked Late</option>
        <option value="lock">Cannot sign attendance</option>
      </select>
    </label>
    <p className="text-xs text-muted-foreground sm:col-span-3">Time only counts while the student keeps the class open. Late is measured from when you press Start.</p>
  </div>;
}

function csvCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function LiveClassDesk({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const { data: sessions = [] } = useQuery({
    queryKey: ['live-sessions', userId],
    queryFn: async () => {
      const { data, error } = await supabase.from('live_sessions').select('*').eq('lecturer_id', userId).order('scheduled_at', { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as LiveSession[];
    },
  });
  const selected = sessions.find((s) => s.id === selectedId) ?? sessions.find((s) => s.status === 'live') ?? sessions[0];
  const { data: questions = [] } = useQuery({
    queryKey: ['live-session-questions', selected?.id],
    enabled: !!selected,
    refetchInterval: selected?.status === 'live' ? 5000 : false,
    queryFn: async () => {
      const { data, error } = await supabase.from('live_session_questions').select('*').eq('session_id', selected!.id).order('created_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: attendance = [] } = useQuery({
    queryKey: ['live-session-attendance', selected?.id],
    enabled: !!selected,
    refetchInterval: selected?.status === 'live' ? 10000 : false,
    queryFn: async () => {
      const { data, error } = await supabase.from('live_session_attendance').select('*').eq('session_id', selected!.id).order('joined_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const studentIds = attendance.map((a) => a.student_id);
  const { data: names = [] } = useQuery({
    queryKey: ['live-attendance-names', studentIds.join(',')],
    enabled: studentIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('student_names', { user_ids: studentIds });
      if (error) throw error;
      return data ?? [];
    },
  });
  const nameFor = (id: string) => names.find((n) => n.id === id)?.display_name || 'Student';

  useEffect(() => {
    if (selected?.status !== 'live') { setNow(null); return; }
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [selected?.status, selected?.id]);

  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['live-sessions', userId] }),
      qc.invalidateQueries({ queryKey: ['live-session-questions', selected?.id] }),
      qc.invalidateQueries({ queryKey: ['live-session-attendance', selected?.id] }),
    ]);
  };
  const changeStatus = async (status: LiveSessionStatus) => {
    if (!selected || !canTransitionLiveSession(selected.status, status)) return;
    if (status === 'ended' && !window.confirm('End this lecture? Students will no longer be able to join attendance or ask new questions.')) return;
    setBusy(true);
    const { error } = await supabase.from('live_sessions').update({ status }).eq('id', selected.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success(status === 'live' ? 'Class is live. Attendance and questions are open.' : 'Lecture ended.'); await refresh(); }
  };
  const answerQuestion = async (question: LiveSessionQuestion) => {
    const { error } = await supabase.rpc('answer_live_session_question', { _question_id: question.id, _answered: !question.is_answered });
    if (error) toast.error(error.message);
    else await qc.invalidateQueries({ queryKey: ['live-session-questions', selected?.id] });
  };
  const exportAttendance = () => {
    if (!selected || !attendance.length) return;
    const rows = [['Student', 'Matric number', 'Joined at', 'Minutes late', 'Minutes in class', 'Status'], ...attendance.map((a) => [nameFor(a.student_id), a.matric_no, a.joined_at, a.joined_after_minutes, Math.floor(a.active_seconds / 60), attendanceStatusLabel(attendanceStatus(selected, a))])];
    const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${selected.course_code.replace(/\s+/g, '-')}-attendance.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return <div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="max-w-2xl text-sm text-muted-foreground">Schedule a lecture, open attendance, answer student questions and export the class record.</p>
      <Button onClick={() => setComposerOpen(true)}><Plus className="size-4" />Schedule live class</Button>
    </div>
    <LiveSessionComposer userId={userId} open={composerOpen} onOpenChange={setComposerOpen} onCreated={setSelectedId} />
    {!sessions.length ? <div className="rounded-lg border border-dashed border-border p-8 text-center"><Video className="mx-auto size-8 text-primary" /><h3 className="mt-3 text-lg">No live classes yet</h3><p className="mt-1 text-sm text-muted-foreground">Schedule your first lecture to open the presenter desk.</p></div> : <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
      <div className="space-y-2">
        {sessions.map((s) => <button key={s.id} onClick={() => setSelectedId(s.id)} className={`w-full rounded-lg border p-3 text-left ${selected?.id === s.id ? 'border-primary bg-primary/5' : 'border-border'}`}>
          <div className="flex items-center justify-between gap-2"><strong className="text-sm">{s.course_code}</strong><SessionBadge status={s.status} /></div>
          <p className="mt-1 line-clamp-2 text-sm">{s.title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{formatLiveSessionDate(s.scheduled_at)}</p>
        </button>)}
      </div>
      {selected && <div className="min-w-0 space-y-5">
        <div className="rounded-lg border border-border p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><SessionBadge status={selected.status} /><h3 className="mt-2 text-xl">{selected.course_code} — {selected.title}</h3><p className="mt-1 text-sm text-muted-foreground">{formatLiveSessionDate(selected.scheduled_at)} · {[selected.department, ...(selected.extra_departments ?? [])].filter(Boolean).join(', ') || 'All departments'} {selected.level}</p></div>
            <Button asChild variant="outline" size="sm"><Link to="/live/$id" params={{ id: selected.id }}>Open classroom<ExternalLink className="size-4" /></Link></Button>
          </div>
          <div className="mt-5 flex min-h-44 flex-col items-center justify-center rounded-lg bg-secondary p-6 text-center">
            <Video className="size-9 text-primary" />
            <p className="mt-3 font-semibold">{selected.status === 'live' ? 'Classroom is live' : 'Presenter video stage'}</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">The video provider is not connected yet. Attendance and Q&A are fully managed here; no camera stream is being simulated.</p>
            {selected.status === 'live' && <p className="mt-3 font-mono text-2xl tabular-nums">{liveElapsedLabel(selected.started_at, now ?? new Date(selected.started_at ?? selected.scheduled_at))}</p>}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {selected.status === 'scheduled' && <Button disabled={busy} onClick={() => void changeStatus('live')}><Play className="size-4" />Start live class</Button>}
            {selected.status === 'live' && <Button disabled={busy} variant="destructive" onClick={() => void changeStatus('ended')}><Square className="size-4" />End lecture</Button>}
            {['scheduled', 'live'].includes(selected.status) && <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"><input type="checkbox" checked={selected.attendance_enabled} onChange={async (e) => {
              const { error } = await supabase.from('live_sessions').update({ attendance_enabled: e.target.checked }).eq('id', selected.id);
              if (error) toast.error(error.message); else await refresh();
            }} />Attendance open</label>}
            {selected.recording_url && <Button asChild variant="outline"><a href={selected.recording_url} target="_blank" rel="noopener noreferrer">Open recording<ExternalLink className="size-4" /></a></Button>}
          </div>
          {['scheduled', 'live'].includes(selected.status) && selected.attendance_enabled && <div className="mt-4 grid"><AttendanceRuleFields key={selected.id} session={selected} onSaved={() => void refresh()} /></div>}
          {selected.status === 'ended' && <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={async (e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            const { error } = await supabase.from('live_sessions').update({ recording_url: String(f.get('recording_url')).trim() }).eq('id', selected.id);
            if (error) toast.error(error.message); else { toast.success('Recording link saved.'); await refresh(); }
          }}><input name="recording_url" type="url" pattern="https://.*" required defaultValue={selected.recording_url} className="field" placeholder="https://… recording link" /><Button variant="outline">Save recording</Button></form>}
        </div>

        <section className="rounded-lg border border-border p-5">
          <div className="flex items-center gap-2"><MessageCircle className="size-5 text-primary" /><h3 className="text-lg">Student questions</h3><span className="text-sm text-muted-foreground">{questions.filter((q) => !q.is_answered).length} waiting</span></div>
          {!questions.length ? <p className="mt-4 text-sm text-muted-foreground">Questions from the student classroom will appear here.</p> : <ul className="mt-4 space-y-3">{[...questions].sort((a, b) => Number(a.is_answered) - Number(b.is_answered)).map((q) => <li key={q.id} className={`rounded-md border p-3 ${q.is_answered ? 'border-border opacity-70' : 'border-primary/40 bg-primary/5'}`}>
            <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{q.student_name}</p><p className="mt-1 whitespace-pre-wrap text-sm">{q.body}</p></div><Button size="sm" variant="ghost" aria-label={q.is_answered ? 'Return question to queue' : 'Mark question answered'} onClick={() => void answerQuestion(q)}><Check className="size-4" /></Button></div>
            <div className="mt-2 flex items-center justify-between"><p className="text-xs text-muted-foreground">{q.is_answered ? 'Answered' : 'Waiting for an answer'}</p><Button size="sm" variant="ghost" aria-label="Remove question" onClick={async () => { const { error } = await supabase.from('live_session_questions').delete().eq('id', q.id); if (error) toast.error(error.message); else await qc.invalidateQueries({ queryKey: ['live-session-questions', selected.id] }); }}><Trash2 className="size-4" /></Button></div>
          </li>)}</ul>}
        </section>

        <section className="rounded-lg border border-border p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Users className="size-5 text-primary" /><h3 className="text-lg">Attendance</h3><span className="text-sm text-muted-foreground">{attendance.length} joined</span></div><Button size="sm" variant="outline" disabled={!attendance.length} onClick={exportAttendance}><Download className="size-4" />Export CSV</Button></div>
          {!canAttendLiveSession(selected) && selected.status === 'live' && <p className="mt-3 text-sm text-muted-foreground">Attendance is switched off for this class.</p>}
          {!attendance.length ? <p className="mt-4 text-sm text-muted-foreground">No students have joined attendance yet.</p> : <ul className="mt-4 divide-y divide-border">{attendance.map((a: LiveSessionAttendance) => <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm"><div><p className="font-semibold">{nameFor(a.student_id)}</p><p className="text-xs text-muted-foreground">{a.matric_no || 'Matric number not supplied'}</p></div><span className="text-right text-xs text-muted-foreground"><span className={`block font-semibold ${attendanceStatus(selected, a) === 'present' ? 'text-primary' : 'text-destructive'}`}>{attendanceStatusLabel(attendanceStatus(selected, a))}</span>{Math.floor(a.active_seconds / 60)} min{a.joined_after_minutes > 0 ? ` · joined +${a.joined_after_minutes}m` : ''}</span></li>)}</ul>}
        </section>
      </div>}
    </div>}
  </div>;
}
