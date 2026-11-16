import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { CalendarClock, Check, Download, ExternalLink, MessageCircle, Play, Plus, Radio, Square, Trash2, Users, Video } from 'lucide-react';
import { useServerFn } from '@tanstack/react-start';
import { pushLiveClassStarted } from '@/lib/campus/push.functions';
import { LecturerPinPanel } from '@/components/campus/LiveAttendanceGuard';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LiveStreamPlayer } from '@/components/campus/LiveStreamPlayer';
import { normalizeStreamProvider, parseCloudflareId, parseYouTubeId, streamProviders, youtubeReplayLink } from '@/lib/campus/live-sessions';
import { AudiencePicker } from '@/components/campus/LecturerDesk';
import {
  attendanceStatus,
  attendanceStatusLabel,
  attendanceOverrideOptions,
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
      attendance_require_matric: f.get('require_matric') === 'on',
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
        <p className="rounded-md bg-secondary p-3 text-xs text-muted-foreground sm:col-span-2">After scheduling, choose YouTube Live (free), a Jitsi room (free) or Cloudflare Stream (premium) on the presenter desk.</p>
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
        <option value="mark_late">Mark Late (can still sign in)</option>
        <option value="lock">Strict Lock (sign-in closes)</option>
      </select>
    </label>
    <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-3"><input name="require_matric" type="checkbox" defaultChecked={session?.attendance_require_matric ?? false} onChange={session ? (e) => void save({ attendance_require_matric: e.target.checked }) : undefined} />Require matric number to sign in (each matric number can only sign in once per class)</label>
    <p className="text-xs text-muted-foreground sm:col-span-3"><strong>Mark Late</strong>: students after the cutoff can still sign in but are flagged Late. <strong>Strict Lock</strong>: sign-in closes at the cutoff; students already signed in keep their place if their network drops. You can always excuse or add a student manually. Time only counts while the student keeps the class open. Late is measured from when you press Start.</p>
  </div>;
}

function AttendanceOverride({ record, onSaved }: { record: LiveSessionAttendance; onSaved: () => void }) {
  const [note, setNote] = useState(record.lecturer_note);
  const save = async (status: string, n = note) => {
    const { error } = await supabase.rpc('set_live_attendance_override', { _attendance_id: record.id, _status: status, _note: n });
    if (error) toast.error(error.message); else { toast.success('Attendance updated.'); onSaved(); }
  };
  return <div className="mt-2 flex flex-wrap gap-2">
    <select aria-label="Attendance decision" className="field h-8 max-w-[14rem] py-0 text-xs" value={record.override_status} onChange={(e) => void save(e.target.value)}>
      {attendanceOverrideOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <input aria-label="Lecturer note" className="field h-8 max-w-[14rem] py-0 text-xs" maxLength={200} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== record.lecturer_note) void save(record.override_status, note); }} />
  </div>;
}

function AddStudentAttendance({ sessionId, onSaved }: { sessionId: string; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
    const { error } = await supabase.rpc('add_live_attendance_manual', { _session_id: sessionId, _username: String(f.get('username') || ''), _matric: String(f.get('matric') || ''), _status: String(f.get('status') || 'present'), _note: String(f.get('note') || '') });
    setBusy(false);
    if (error) toast.error(error.message); else { toast.success('Student added to attendance.'); setOpen(false); onSaved(); }
  };
  return <>
    <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Plus className="size-4" />Add student</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent>
      <DialogHeader><DialogTitle>Add a student manually</DialogTitle><DialogDescription>For a student who could not sign in, for example because their network dropped or sign-in had closed.</DialogDescription></DialogHeader>
      <form className="grid gap-3" onSubmit={submit}>
        <input name="username" required className="field" placeholder="Student's My Campulse username, e.g. @ada" />
        <input name="matric" className="field" maxLength={30} placeholder="Matric number (optional)" />
        <select name="status" className="field" defaultValue="present"><option value="present">Present</option><option value="late">Late</option><option value="excused">Excused</option></select>
        <input name="note" className="field" maxLength={200} placeholder="Reason (optional), e.g. network outage" />
        <Button disabled={busy}>{busy ? 'Adding…' : 'Add to attendance'}</Button>
      </form>
    </DialogContent></Dialog>
  </>;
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
      if (!selected) return [];
      const { data, error } = await supabase.from('live_session_questions').select('*').eq('session_id', selected.id).order('created_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: attendance = [] } = useQuery({
    queryKey: ['live-session-attendance', selected?.id],
    enabled: !!selected,
    refetchInterval: selected?.status === 'live' ? 10000 : false,
    queryFn: async () => {
      if (!selected) return [];
      const { data, error } = await supabase.from('live_session_attendance').select('*').eq('session_id', selected.id).order('joined_at', { ascending: true });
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
  const notifyLive = useServerFn(pushLiveClassStarted);
  const changeStatus = async (status: LiveSessionStatus) => {
    if (!selected || !canTransitionLiveSession(selected.status, status)) return;
    if (status === 'ended' && !window.confirm('End this lecture? Students will no longer be able to join attendance or ask new questions.')) return;
    setBusy(true);
    const replay = status === 'ended' && !selected.recording_url ? youtubeReplayLink(selected.stream_provider, selected.playback_url) : null;
    const { error } = await supabase.from('live_sessions').update({ status, ...(replay ? { recording_url: replay } : {}) }).eq('id', selected.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { if (status === 'live') void notifyLive({ data: { id: selected.id } }).catch(() => undefined); toast.success(status === 'live' ? 'Class is live. Attendance and questions are open.' : 'Lecture ended.'); await refresh(); }
  };
  const answerQuestion = async (question: LiveSessionQuestion) => {
    const { error } = await supabase.rpc('answer_live_session_question', { _question_id: question.id, _answered: !question.is_answered });
    if (error) toast.error(error.message);
    else await qc.invalidateQueries({ queryKey: ['live-session-questions', selected?.id] });
  };
  const exportAttendance = () => {
    if (!selected || !attendance.length) return;
    const rows = [['Student', 'Matric number', 'Joined at', 'Minutes late', 'Minutes in class', 'Status', 'Class codes confirmed', 'Device', 'Set by lecturer', 'Lecturer note'], ...attendance.map((a) => [nameFor(a.student_id), a.matric_no, a.joined_at, a.joined_after_minutes, Math.floor(a.active_seconds / 60), attendanceStatusLabel(attendanceStatus(selected, a)), `${a.pin_checks} of ${selected.pin_rounds}`, a.device_label, a.override_status || a.added_by_lecturer ? 'Yes' : 'No', a.lecturer_note])];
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
          <div className="mt-5"><LiveStreamPlayer key={selected.id + selected.stream_provider + selected.playback_url} provider={selected.stream_provider} link={selected.playback_url} sessionId={selected.id} title={`${selected.course_code} live video`} fallback="Choose how you will stream below. For YouTube, go live as Unlisted in YouTube Studio and paste the link." /></div>
          {selected.status === 'live' && <p className="mt-3 text-center font-mono text-2xl tabular-nums">{liveElapsedLabel(selected.started_at, now ?? new Date(selected.started_at ?? selected.scheduled_at))}</p>}
          {selected.status !== 'cancelled' && <StreamSettings key={`s-${selected.id}`} session={selected} onSaved={() => void refresh()} />}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {selected.status === 'scheduled' && <Button disabled={busy} onClick={() => void changeStatus('live')}><Play className="size-4" />Start live class</Button>}
            {selected.status === 'live' && <Button disabled={busy} variant="destructive" onClick={() => void changeStatus('ended')}><Square className="size-4" />End lecture</Button>}
            {['scheduled', 'live'].includes(selected.status) && <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"><input type="checkbox" checked={selected.attendance_enabled} onChange={async (e) => {
              const { error } = await supabase.from('live_sessions').update({ attendance_enabled: e.target.checked }).eq('id', selected.id);
              if (error) toast.error(error.message); else await refresh();
            }} />Attendance open</label>}
            {selected.recording_url && <Button asChild variant="outline"><a href={selected.recording_url} target="_blank" rel="noopener noreferrer">Open recording<ExternalLink className="size-4" /></a></Button>}
          </div>
          {selected.status === 'live' && selected.attendance_enabled && <LecturerPinPanel sessionId={selected.id} rounds={selected.pin_rounds} joined={attendance.length} verified={attendance.filter((a) => a.pin_last_round && a.pin_last_round === selected.pin_round).length} onChange={() => void refresh()} />}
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
          <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Users className="size-5 text-primary" /><h3 className="text-lg">Attendance</h3><span className="text-sm text-muted-foreground">{attendance.length} joined</span></div><div className="flex gap-2">{['live', 'ended'].includes(selected.status) && <AddStudentAttendance sessionId={selected.id} onSaved={() => void refresh()} />}<Button size="sm" variant="outline" disabled={!attendance.length} onClick={exportAttendance}><Download className="size-4" />Export CSV</Button></div></div>
          {!canAttendLiveSession(selected) && selected.status === 'live' && <p className="mt-3 text-sm text-muted-foreground">Attendance is switched off for this class.</p>}
          {!attendance.length ? <p className="mt-4 text-sm text-muted-foreground">No students have joined attendance yet.</p> : <ul className="mt-4 divide-y divide-border">{attendance.map((a: LiveSessionAttendance) => <li key={a.id} className="flex items-start justify-between gap-3 py-2 text-sm"><div><p className="font-semibold">{nameFor(a.student_id)}{a.added_by_lecturer && <span className="ml-2 text-xs font-normal text-muted-foreground">added by you</span>}</p><p className="text-xs text-muted-foreground">{a.matric_no || 'Matric number not supplied'}</p><AttendanceOverride key={`${a.id}-${a.override_status}`} record={a} onSaved={() => void refresh()} /></div><span className="text-right text-xs text-muted-foreground"><span className={`block font-semibold ${attendanceStatus(selected, a) === 'present' || attendanceStatus(selected, a) === 'excused' ? 'text-primary' : 'text-destructive'}`}>{attendanceStatusLabel(attendanceStatus(selected, a))}</span>{Math.floor(a.active_seconds / 60)} min{a.joined_after_minutes > 0 ? ` · joined +${a.joined_after_minutes}m` : ''}{selected.pin_rounds > 0 ? ` · codes ${a.pin_checks}/${selected.pin_rounds}` : ''}</span></li>)}</ul>}
        </section>
      </div>}
    </div>}
  </div>;
}

function StreamSettings({ session, onSaved }: { session: LiveSession; onSaved: () => void }) {
  const [provider, setProvider] = useState(normalizeStreamProvider(session.stream_provider));
  const [link, setLink] = useState(session.playback_url);
  const [busy, setBusy] = useState(false);
  const info = streamProviders.find((p) => p.value === provider) ?? streamProviders[0];
  async function save(e: FormEvent) {
    e.preventDefault();
    const value = link.trim();
    if (provider === 'youtube' && !parseYouTubeId(value)) return void toast.error('Paste a valid YouTube link.');
    if (provider === 'cloudflare' && !parseCloudflareId(value)) return void toast.error('Paste a valid Cloudflare Stream video ID or link.');
    setBusy(true);
    const patch: { stream_provider: string; playback_url: string; recording_url?: string } = { stream_provider: provider, playback_url: provider === 'jitsi' ? '' : value };
    if (provider === 'youtube' && session.status === 'ended' && !session.recording_url) patch.recording_url = value;
    const { error } = await supabase.from('live_sessions').update(patch).eq('id', session.id);
    setBusy(false);
    if (error) toast.error(error.message); else { toast.success('Video settings saved.'); onSaved(); }
  }
  return <form className="mt-4 grid gap-2 rounded-lg border border-border p-4" onSubmit={save}>
    <label className="text-xs font-semibold">Video stream<select className="field mt-2" value={provider} onChange={(e) => setProvider(normalizeStreamProvider(e.target.value))}>{streamProviders.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></label>
    <p className="text-xs text-muted-foreground">{info?.note}</p>
    {provider === 'youtube' && <div className="flex flex-col items-start gap-2 border-y border-border py-3">
      <Button asChild size="sm" variant="outline"><a href="https://studio.youtube.com" target="_blank" rel="noopener noreferrer"><Video className="size-4" />Open YouTube Studio<ExternalLink className="size-4" /></a></Button>
      <p className="text-xs text-muted-foreground">In Studio, choose Go Live and set visibility to Unlisted. Return to this My Campulse tab, paste the share link below and save it before starting class.</p>
      <p className="text-xs text-muted-foreground">YouTube may require channel verification and up to 24 hours to enable your first live stream. Unlisted videos can be watched by anyone who has the link.</p>
    </div>}
    {provider !== 'jitsi' && <label className="text-xs font-semibold">{provider === 'youtube' ? 'YouTube live or replay link' : 'Cloudflare Stream video'}<input className="field mt-2" value={link} onChange={(e) => setLink(e.target.value)} maxLength={500} placeholder={provider === 'youtube' ? 'https://youtube.com/live/…' : 'Cloudflare Stream video ID'} /></label>}
    <div><Button size="sm" disabled={busy}>{busy ? 'Saving…' : 'Save video'}</Button></div>
  </form>;
}
