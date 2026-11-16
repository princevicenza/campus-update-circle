import { useCallback, useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarClock, CheckCircle2, MessageCircle, Radio, Users, Video } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { LiveStreamPlayer } from '@/components/campus/LiveStreamPlayer';
import { DeviceTransferPanel, StudentPinPrompt, liveDeviceLabel, useLiveDevice } from '@/components/campus/LiveAttendanceGuard';
import { attendanceLocked, attendanceStatus, attendanceStatusLabel, canAttendLiveSession, formatLiveSessionDate, liveReplaySource, liveSessionStatusLabel, type LiveSession } from '@/lib/campus/live-sessions';

export const Route = createFileRoute('/live/$id')({
  head: () => pageHead('Live class', 'Join your My Campulse live class, record attendance and ask your lecturer questions during the session.'),
  component: LiveClassroom,
});

function LiveClassroom() {
  const { id } = Route.useParams();
  const { user, ready } = useStudent();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [savedMatric, setSavedMatric] = useState('');
  useEffect(() => { if (!user) return; try { setSavedMatric(localStorage.getItem(`campulse-matric-${user.id}`) || ''); } catch { /* storage unavailable */ } }, [user]);
  const { data: session, isLoading } = useQuery({
    queryKey: ['live-classroom', id, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('live_sessions').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data as LiveSession | null;
    },
  });
  const { data: questions = [] } = useQuery({
    queryKey: ['live-classroom-questions', id],
    enabled: !!session,
    refetchInterval: session?.status === 'live' ? 5000 : false,
    queryFn: async () => {
      const { data, error } = await supabase.from('live_session_questions').select('*').eq('session_id', id).order('created_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: attendance } = useQuery({
    queryKey: ['my-live-attendance', id, user?.id],
    enabled: !!session && !!user,
    refetchInterval: session?.status === 'live' ? 60_000 : false,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase.from('live_session_attendance').select('*').eq('session_id', id).eq('student_id', user.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const displayName = String((user?.user_metadata as Record<string, unknown> | undefined)?.['full_name'] ?? '');
  const isHost = !!user && session?.lecturer_id === user.id;
  const replay = session ? liveReplaySource(session) : null;

  const refreshMine = useCallback(() => { void qc.invalidateQueries({ queryKey: ['my-live-attendance', id, user?.id] }); void qc.invalidateQueries({ queryKey: ['live-classroom', id, user?.id] }); }, [qc, id, user?.id]);
  const device = useLiveDevice(id, !!attendance?.id && session?.status === 'live', refreshMine);
  useEffect(() => { if (session?.status !== 'live') return; const t = window.setInterval(() => void qc.invalidateQueries({ queryKey: ['live-classroom', id, user?.id] }), 15_000); return () => window.clearInterval(t); }, [session?.status, qc, id, user?.id]);

  if (!ready || (user && isLoading)) return <Shell><div className="campus-container py-16"><p>Loading classroom…</p></div></Shell>;
  if (!user) return <Shell><div className="campus-container max-w-2xl py-16"><h1 className="text-3xl">Sign in to join this live class.</h1><p className="mt-3 text-muted-foreground">Live classes, attendance and questions are available to verified My Campulse members.</p><Button asChild className="mt-6"><Link to="/auth">Sign in or create an account</Link></Button></div></Shell>;

  return <Shell><div className="campus-container max-w-4xl py-10">
    {!session ? <><h1 className="text-3xl">Classroom not available.</h1><p className="mt-3 text-muted-foreground">This session may not be intended for your department or level, or the link is incorrect.</p></> : <>
      <div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold uppercase">{session.status === 'live' && <Radio className="size-3" />}{liveSessionStatusLabel(session.status)}</span><span className="text-sm font-semibold">{session.course_code}</span></div>
      <h1 className="mt-3 text-4xl">{session.title}</h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><CalendarClock className="size-4" />{formatLiveSessionDate(session.scheduled_at)}</p>

      <section className="mt-8">
        {session.status === 'live' || (session.status === 'scheduled' && session.stream_provider !== 'jitsi')
          ? <LiveStreamPlayer provider={session.stream_provider} link={session.playback_url} sessionId={session.id} displayName={displayName} title={`${session.course_code} live class`} fallback={session.status === 'live' ? 'The class is open. The lecturer has not added the video yet.' : 'This lecture has not started.'} />
          : session.status === 'ended' && replay
            ? <LiveStreamPlayer provider={replay.provider} link={replay.link} sessionId={session.id} title={`${session.course_code} replay`} fallback="Replay is not available in My Campulse." />
            : <div className="flex aspect-video flex-col items-center justify-center rounded-xl bg-secondary p-6 text-center"><Video className="size-10 text-primary" /><p className="mt-3 text-sm text-muted-foreground">{session.status === 'cancelled' ? 'This lecture was cancelled.' : session.status === 'ended' ? 'This lecture has ended.' : 'This lecture has not started.'}</p></div>}
        {session.status === 'ended' && session.recording_url && <Button asChild variant="outline" className="mt-3"><a href={session.recording_url} target="_blank" rel="noopener noreferrer">Open recording</a></Button>}
      </section>

      {!isHost && canAttendLiveSession(session) && <section className="mt-6 rounded-lg border border-border p-5">
        <h2 className="flex items-center gap-2 text-xl"><Users className="size-5 text-primary" />Attendance</h2>
        {(session.attendance_min_minutes > 0 || session.attendance_late_after_minutes > 0) && <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">
          {session.attendance_min_minutes > 0 && <li>Stay in this class for at least {session.attendance_min_minutes} minutes to be counted present.</li>}
          {session.attendance_require_matric && <li>Your matric number is required, and each matric number can sign in only once.</li>}
          {session.attendance_late_after_minutes > 0 && <li>{session.attendance_late_policy === 'lock' ? `Attendance closes ${session.attendance_late_after_minutes} minutes after the class starts.` : `Joining ${session.attendance_late_after_minutes}+ minutes after the start is marked Late.`}</li>}
        </ul>}
        {attendance ? <div className="mt-3 text-sm"><p className="flex items-center gap-2 font-semibold text-primary"><CheckCircle2 className="size-5" />Signed in · {attendanceStatusLabel(attendanceStatus(session, attendance))}</p><p className="mt-1 text-muted-foreground">{Math.floor(attendance.active_seconds / 60)}{session.attendance_min_minutes > 0 ? ` of ${session.attendance_min_minutes}` : ''} minutes counted{session.pin_rounds > 0 ? ` · ${attendance.pin_checks} of ${session.pin_rounds} class codes confirmed` : ''}. Keep this tab open while attending.</p>{session.status === 'live' && <><DeviceTransferPanel sessionId={id} token={device.token} beat={device.beat} ping={device.ping} />{device.beat?.state === 'active' && <StudentPinPrompt sessionId={id} token={device.token} round={session.pin_round} expiresAt={session.pin_expires_at} verifiedRound={attendance.pin_last_round} onDone={refreshMine} />}</>}</div> : attendanceLocked(session, session.started_at, new Date()) ? <p className="mt-3 text-sm font-semibold text-destructive">Attendance closed {session.attendance_late_after_minutes} minutes after the class started.</p> : <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={async (e) => {
          e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
          const matric = String(f.get('matric_no') || '').trim().toUpperCase();
          const { error } = await supabase.from('live_session_attendance').insert({ session_id: id, student_id: user.id, matric_no: matric, device_token: device.token, device_label: liveDeviceLabel() });
          try { if (f.get('remember') === 'on' && matric) localStorage.setItem(`campulse-matric-${user.id}`, matric); else if (f.get('remember') !== 'on') localStorage.removeItem(`campulse-matric-${user.id}`); } catch { /* storage unavailable */ }
          setBusy(false);
          if (error) toast.error(error.message); else { toast.success('Attendance recorded.'); await qc.invalidateQueries({ queryKey: ['my-live-attendance', id, user.id] }); }
        }}><div className="flex flex-1 flex-col gap-1"><input name="matric_no" className="field" maxLength={30} required={session.attendance_require_matric} defaultValue={savedMatric} key={savedMatric} placeholder={session.attendance_require_matric ? 'Matric number (required)' : 'Matric number (optional)'} /><label className="flex items-center gap-2 text-xs text-muted-foreground"><input name="remember" type="checkbox" defaultChecked={!!savedMatric} key={`r-${savedMatric}`} />Remember on this device only (never shown on your profile)</label></div><Button disabled={busy}>{busy ? 'Joining…' : 'Mark me present'}</Button></form>}
      </section>}

      <section className="mt-6 rounded-lg border border-border p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl"><MessageCircle className="size-5 text-primary" />Lecture questions</h2><span className="text-sm text-muted-foreground">{questions.length}</span></div>
        {!isHost && session.status === 'live' && <form className="mt-4" onSubmit={async (e) => {
          e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); setBusy(true);
          const { error } = await supabase.from('live_session_questions').insert({ session_id: id, student_id: user.id, body: String(f.get('question')).trim() });
          setBusy(false);
          if (error) toast.error(error.message); else { toast.success('Question sent to the lecturer.'); form.reset(); await qc.invalidateQueries({ queryKey: ['live-classroom-questions', id] }); }
        }}><label className="text-sm font-semibold">Ask the lecturer<textarea name="question" className="field mt-2" required minLength={1} maxLength={300} rows={3} placeholder="What would you like explained?" /></label><Button className="mt-3" disabled={busy}>{busy ? 'Sending…' : 'Send question'}</Button></form>}
        {!questions.length ? <p className="mt-5 text-sm text-muted-foreground">No questions yet.</p> : <ul className="mt-5 space-y-3">{questions.map((q) => <li key={q.id} className="rounded-md bg-secondary p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{q.student_name}</p>{q.is_answered && <span className="text-xs font-bold text-primary">Answered</span>}</div><p className="mt-2 whitespace-pre-wrap text-sm">{q.body}</p></li>)}</ul>}
      </section>
    </>}
  </div></Shell>;
}
