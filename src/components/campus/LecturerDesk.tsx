import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { pushLecturerNotice } from '@/lib/campus/push.functions';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BadgeCheck, Trash2, FileText, PlayCircle, Link as LinkIcon } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { videoSource } from '@/lib/campus/video';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { faculties, directory, levels, dateLabel } from '@/lib/campus/data';
import { DAYS, audienceDepartments, noticeForStudent, normCode, sortByTime, timeLabel, type TimetableEntry } from '@/lib/campus/timetable';
import { useMyTimetable, BellToggle } from '@/components/campus/Timetable';
import { PushToggle } from '@/components/campus/PushToggle';

export const noticeKinds: Record<string, string> = {
  notice: 'Notice', test: 'Test / exam', venue: 'Venue change', assignment: 'Assignment', cancelled: 'Class cancelled',
};
const undergradLevels = levels.filter((l) => l !== 'Graduate');

type Notice = { id: string; kind: string; course_code: string; department: string; level: string; extra_departments: string[]; title: string; body: string; author_name: string; created_at: string };

function NoticeList({ items, canDelete, highlight }: { items: Notice[]; canDelete?: boolean | undefined; highlight?: Set<string> | undefined }) {
  const qc = useQueryClient();
  if (!items.length) return <p className="text-sm text-muted-foreground">No lecturer notices yet.</p>;
  return (
    <ul className="space-y-3">
      {items.map((n) => {
        const mine = !!highlight && !!n.course_code && highlight.has(normCode(n.course_code));
        return (
        <li key={n.id} className={`rounded-lg border p-4 ${mine ? 'border-primary bg-primary/5' : 'border-border'}`}>
          {mine && <p className="mb-1 text-[11px] font-bold uppercase text-primary">Your course · {n.course_code}</p>}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-sm bg-primary/10 px-2 py-0.5 font-bold uppercase text-primary">{noticeKinds[n.kind] ?? 'Notice'}</span>
            {n.course_code && <span className="font-semibold">{n.course_code}</span>}
            <span className="text-muted-foreground">{[audienceDepartments(n).join(', '), n.level].filter(Boolean).join(' · ') || 'All students'} · {dateLabel(n.created_at)}</span>
          </div>
          <h3 className="mt-2 text-base">{n.title}</h3>
          {n.body && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{n.body}</p>}
          <div className="mt-2 flex items-center justify-between">
            <p className="flex items-center gap-1 text-xs font-semibold"><BadgeCheck className="size-3.5 text-primary" />{n.author_name || 'Verified lecturer'}</p>
            {canDelete && <Button size="sm" variant="ghost" aria-label="Delete notice" onClick={async () => {
              const { error } = await supabase.from('lecturer_notices').delete().eq('id', n.id);
              if (error) toast.error(error.message); else { toast.success('Notice removed.'); void qc.invalidateQueries({ queryKey: ['lecturer-notices'] }); }
            }}><Trash2 /></Button>}
          </div>
        </li>);
      })}
    </ul>
  );
}

async function fetchNotices(limit: number, authorId?: string) {
  let q = supabase.from('lecturer_notices').select('*').order('created_at', { ascending: false }).limit(limit);
  if (authorId) q = q.eq('author_id', authorId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Notice[];
}

/** Official lecturer notices, filtered to a department/level when given. */
export function LecturerNotices({ department, level, authorId, limit = 20, canDelete }: { department?: string | undefined; level?: string | undefined; authorId?: string | undefined; limit?: number; canDelete?: boolean }) {
  const { data = [] } = useQuery({ queryKey: ['lecturer-notices', authorId, limit], queryFn: () => fetchNotices(limit, authorId) });
  const items = department || level ? data.filter((n) => noticeForStudent(n, { department: department ?? '', level: level ?? '' }, new Set())) : data;
  return <NoticeList items={items} canDelete={canDelete} />;
}

/** Student dashboard feed: notices for their department/level plus any notice naming a course on their timetable. */
export function MyCourseNotices({ limit = 8 }: { limit?: number }) {
  const { data: tt } = useMyTimetable();
  const { data = [] } = useQuery({ queryKey: ['lecturer-notices', undefined, 60], queryFn: () => fetchNotices(60) });
  if (!tt) return <p className="text-sm text-muted-foreground">Sign in to see notices from your lecturers.</p>;
  const codes = new Set(tt.mine.map((e) => normCode(e.course_code)).filter(Boolean));
  const items = data.filter((n) => noticeForStudent(n, tt.me, codes));
  const ranked = [...items.filter((n) => codes.has(normCode(n.course_code))), ...items.filter((n) => !codes.has(normCode(n.course_code)))].slice(0, limit);
  return <NoticeList items={ranked} highlight={codes} />;
}

const allDepartments = [...new Set(Object.values(directory).flat())].sort();

/** Home department is pre-filled from the lecturer's profile; extra departments offering the course are optional. */
export function AudiencePicker({ prefix, userId }: { prefix: string; userId: string }) {
  const { data: home } = useQuery({
    queryKey: ['lecturer-home', userId],
    queryFn: async () => (await supabase.from('profiles').select('faculty,department').eq('id', userId).single()).data,
  });
  return home === undefined ? null : <AudienceFields key={home?.department ?? ''} prefix={prefix} homeFaculty={home?.faculty ?? ''} homeDept={home?.department ?? ''} />;
}

function AudienceFields({ prefix, homeFaculty, homeDept }: { prefix: string; homeFaculty: string; homeDept: string }) {
  const [faculty, setFaculty] = useState(homeFaculty);
  const [dept, setDept] = useState(homeDept);
  const [extra, setExtra] = useState<string[]>([]);
  const toggle = (d: string) => setExtra((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));
  return <>
    <label className="text-xs font-semibold">Faculty<select className="field mt-2" value={faculty} onChange={(e) => { setFaculty(e.target.value); setDept(''); }}><option value="">All faculties</option>{faculties.map((x) => <option key={x}>{x}</option>)}</select><input type="hidden" name={`${prefix}faculty`} value={faculty} /></label>
    <label className="text-xs font-semibold">Main department<select className="field mt-2" name={`${prefix}department`} value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{(directory[faculty] ?? []).map((x) => <option key={x}>{x}</option>)}</select></label>
    <label className="text-xs font-semibold">Level<select className="field mt-2" name={`${prefix}level`}><option value="">All levels</option>{undergradLevels.map((x) => <option key={x}>{x}</option>)}</select></label>
    <details className="rounded-md border border-border p-3 text-xs sm:col-span-full">
      <summary className="cursor-pointer font-semibold">Other departments offering this course{extra.length ? ` (${extra.length})` : ''}</summary>
      {extra.length > 0 && <p className="mt-2 text-muted-foreground">Also sent to: {extra.join(', ')}</p>}
      <div className="mt-3 grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2">
        {allDepartments.filter((d) => d !== dept).map((d) => <label key={d} className="flex items-center gap-2 font-normal"><input type="checkbox" checked={extra.includes(d)} onChange={() => toggle(d)} />{d}</label>)}
      </div>
      <input type="hidden" name={`${prefix}extra`} value={JSON.stringify(extra.filter((d) => d !== dept))} />
    </details>
  </>;
}

const extraFrom = (f: FormData, key: string) => { try { return (JSON.parse(String(f.get(key) || '[]')) as string[]).slice(0, 40); } catch { return []; } };

export function NoticeComposer({ userId, authorName }: { userId: string; authorName: string }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const pushNotice = useServerFn(pushLecturerNotice);
  return (
    <form className="grid gap-3 rounded-lg border border-border p-5 sm:grid-cols-3" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      setBusy(true);
      const { data: created, error } = await supabase.from('lecturer_notices').insert({
        author_id: userId, author_name: authorName,
        kind: String(f.get('kind')), course_code: String(f.get('course_code') || '').trim().toUpperCase(),
        faculty: String(f.get('n_faculty') || ''), department: String(f.get('n_department') || ''), level: String(f.get('n_level') || ''), extra_departments: extraFrom(f, 'n_extra'),
        title: String(f.get('title')).trim(), body: String(f.get('body') || '').trim(),
      }).select('id').single();
      if (created) void pushNotice({ data: { id: created.id } }).catch(() => undefined);
      setBusy(false);
      if (error) toast.error(error.message);
      else { toast.success('Notice published to your students.'); (e.target as HTMLFormElement).reset(); void qc.invalidateQueries({ queryKey: ['lecturer-notices'] }); }
    }}>
      <p className="text-xs text-muted-foreground sm:col-span-3">Goes live instantly with your Verified Lecturer badge — no editor review.</p>
      <label className="text-xs font-semibold">Type<select name="kind" className="field mt-2">{Object.entries(noticeKinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="text-xs font-semibold">Course code<input name="course_code" className="field mt-2" maxLength={20} placeholder="e.g. CSC 201" /></label>
      <span />
      <AudiencePicker prefix="n_" userId={userId} />
      <label className="text-xs font-semibold sm:col-span-3">Headline<input name="title" className="field mt-2" required minLength={3} maxLength={160} placeholder="CSC 201 test moved to Friday 9am, BOOC" /></label>
      <label className="text-xs font-semibold sm:col-span-3">Details (optional)<textarea name="body" className="field mt-2" rows={3} maxLength={3000} /></label>
      <div className="sm:col-span-3"><Button disabled={busy}>{busy ? 'Publishing…' : 'Publish notice now'}</Button></div>
    </form>
  );
}

/** "My Teaching Schedule & Venues" — only the classes this lecturer posted. */
export function TeachingSchedule({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('physical');
  const { data = [] } = useQuery({
    queryKey: ['teaching', userId],
    queryFn: async () => {
      const { data, error } = await supabase.from('timetable_entries').select('*').eq('owner_id', userId).eq('scope', 'class');
      if (error) throw error;
      return (data ?? []) as TimetableEntry[];
    },
  });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['teaching'] }); void qc.invalidateQueries({ queryKey: ['timetable'] }); };
  const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => data.some((e) => e.day_of_week === d));
  return (
    <>
    <div className="mb-4 grid gap-2 sm:grid-cols-2">
      <PushToggle userId={userId} />
      <BellToggle />
    </div>
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div>
        {!data.length ? <p className="text-sm text-muted-foreground">No lectures yet. Add your first class — students in the departments and level you pick get it on their timetable automatically, with bell reminders 1 hour, 30 minutes and at start time.</p>
          : days.map((d) => (
            <div key={d} className="mb-4">
              <h3 className="text-sm font-bold">{DAYS[d]}</h3>
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                {data.filter((e) => e.day_of_week === d).sort(sortByTime).map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 p-3 text-sm">
                    <div>
                      <p className="font-semibold">{e.course_code} {e.title && <span className="font-normal">— {e.title}</span>}</p>
                      <p className="text-xs text-muted-foreground">{timeLabel(e.start_time)}–{timeLabel(e.end_time)} · {e.mode === 'online' ? 'Online' : e.venue || 'Venue not set'} · {audienceDepartments(e).join(', ') || 'All departments'} {e.level}</p>
                    </div>
                    <Button size="sm" variant="ghost" aria-label="Remove class" onClick={async () => {
                      const { error } = await supabase.from('timetable_entries').delete().eq('id', e.id);
                      if (error) toast.error(error.message); else { toast.success('Class removed.'); refresh(); }
                    }}><Trash2 /></Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
      <form className="grid gap-3 rounded-lg border border-border p-5 sm:grid-cols-2" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        const { error } = await supabase.from('timetable_entries').insert({
          owner_id: userId, scope: 'class', room_id: null,
          faculty: String(f.get('s_faculty') || ''), department: String(f.get('s_department') || ''), level: String(f.get('s_level') || ''), extra_departments: extraFrom(f, 's_extra'),
          course_code: String(f.get('course_code')).trim().toUpperCase(), title: String(f.get('title') || '').trim(),
          day_of_week: Number(f.get('day')), start_time: String(f.get('start')), end_time: String(f.get('end')),
          mode, venue: String(f.get('venue') || '').trim(), note: '',
        });
        setBusy(false);
        if (error) toast.error(error.message.includes('check') ? 'The end time must be after the start time.' : error.message);
        else { toast.success('Lecture added. Students will get reminders.'); (e.target as HTMLFormElement).reset(); refresh(); }
      }}>
        <h3 className="text-base sm:col-span-2">Add a lecture</h3>
        <label className="text-xs font-semibold">Course code<input name="course_code" className="field mt-2" required maxLength={20} placeholder="MTH 101" /></label>
        <label className="text-xs font-semibold">Course title<input name="title" className="field mt-2" maxLength={120} /></label>
        <AudiencePicker prefix="s_" userId={userId} />
        <label className="text-xs font-semibold">Day<select name="day" className="field mt-2" defaultValue="1">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>
        <label className="text-xs font-semibold">Starts<input name="start" type="time" className="field mt-2" required /></label>
        <label className="text-xs font-semibold">Ends<input name="end" type="time" className="field mt-2" required /></label>
        <label className="text-xs font-semibold">Mode<select className="field mt-2" value={mode} onChange={(e) => setMode(e.target.value)}><option value="physical">Physical</option><option value="online">Online</option></select></label>
        <label className="text-xs font-semibold sm:col-span-2">{mode === 'online' ? 'Meeting link or note' : 'Lecture venue'}<input name="venue" className="field mt-2" maxLength={160} placeholder={mode === 'online' ? 'https://…' : 'e.g. BOOC, Room 2'} /></label>
        <div className="sm:col-span-2"><Button disabled={busy}>{busy ? 'Saving…' : 'Add to my schedule'}</Button></div>
      </form>
    </div>
    </>
  );
}

export function OfficeHoursForm({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['office', userId],
    queryFn: async () => (await supabase.from('profiles').select('staff_title,office_location,office_hours').eq('id', userId).single()).data,
  });
  if (!data) return null;
  return (
    <form className="grid gap-3 rounded-lg border border-border p-5" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const { error } = await supabase.from('profiles').update({
        staff_title: String(f.get('staff_title') || '').trim().slice(0, 80),
        office_location: String(f.get('office_location') || '').trim().slice(0, 160),
        office_hours: String(f.get('office_hours') || '').trim().slice(0, 300),
      }).eq('id', userId);
      if (error) toast.error(error.message); else { toast.success('Office hours saved. Students see them on your profile.'); void qc.invalidateQueries({ queryKey: ['office'] }); }
    }}>
      <label className="text-xs font-semibold">Title<input name="staff_title" className="field mt-2" defaultValue={data.staff_title} maxLength={80} placeholder="e.g. Dr., Senior Lecturer" /></label>
      <label className="text-xs font-semibold">Office<input name="office_location" className="field mt-2" defaultValue={data.office_location} maxLength={160} placeholder="Faculty of Technology, Room 204" /></label>
      <label className="text-xs font-semibold">Visiting hours<input name="office_hours" className="field mt-2" defaultValue={data.office_hours} maxLength={300} placeholder="Tue & Thu, 11am – 1pm" /></label>
      <div><Button variant="outline">Save office hours</Button></div>
    </form>
  );
}

function MaterialRow({ h, editable, onRemove }: { h: Material; editable?: boolean | undefined; onRemove: () => void }) {
  const label = <>{h.course_code && <strong>{h.course_code}</strong>} {h.title}</>;
  const badge = <span className="rounded-sm bg-secondary px-1.5 py-0.5 text-[10px] font-bold uppercase">{h.kind === 'pdf' ? 'PDF' : h.kind === 'video' ? 'Video' : 'Link'}</span>;
  const openPdf = async () => {
    const { data, error } = await supabase.storage.from('course-materials').createSignedUrl(h.file_path, 3600);
    if (error || !data) toast.error('Could not open this PDF.'); else window.open(data.signedUrl, '_blank', 'noopener');
  };
  return (
    <li className="flex items-center justify-between gap-3 p-3 text-sm">
      {h.kind === 'video' ? <Link to="/watch/$id" params={{ id: h.id }} className="flex items-center gap-2 hover:text-primary"><PlayCircle className="size-4 text-primary" />{badge}{label}</Link>
        : h.kind === 'pdf' ? <button onClick={openPdf} className="flex items-center gap-2 text-left hover:text-primary"><FileText className="size-4 text-primary" />{badge}{label}</button>
        : <a href={h.link_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary"><LinkIcon className="size-4 text-primary" />{badge}{label}</a>}
      {editable && <Button size="sm" variant="ghost" aria-label="Remove material" onClick={onRemove}><Trash2 /></Button>}
    </li>
  );
}

type Material = { id: string; kind: string; course_code: string; title: string; link_url: string; file_path: string };

export function Handouts({ authorId, editable }: { authorId: string; editable?: boolean }) {
  const qc = useQueryClient();
  const [kind, setKind] = useState<'pdf' | 'video' | 'link'>('pdf');
  const [busy, setBusy] = useState(false);
  const { data = [] } = useQuery({
    queryKey: ['handouts', authorId],
    queryFn: async () => (await supabase.from('lecturer_handouts').select('*').eq('author_id', authorId).order('created_at', { ascending: false })).data ?? [],
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['handouts'] });
  return (
    <div>
      {editable && <form className="mb-4 grid gap-3 rounded-lg border border-border p-5 sm:grid-cols-[120px_1fr_1fr_auto] sm:items-end" onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        let file_path = ''; let link_url = String(f.get('link_url') || '').trim();
        if (kind === 'pdf') {
          const file = f.get('file');
          if (!(file instanceof File) || !file.size) { toast.error('Choose a PDF file.'); return; }
          if (file.type !== 'application/pdf' || file.size > 20 * 1024 * 1024) { toast.error('File must be a PDF under 20MB.'); return; }
          setBusy(true);
          file_path = `${authorId}/${crypto.randomUUID()}.pdf`;
          const up = await supabase.storage.from('course-materials').upload(file_path, file, { contentType: 'application/pdf' });
          if (up.error) { setBusy(false); toast.error(up.error.message); return; }
          link_url = '';
        } else if (kind === 'video' && !videoSource(link_url)) {
          toast.error('Paste a YouTube, Vimeo, Google Drive or .mp4 video link.'); return;
        }
        setBusy(true);
        const { error } = await supabase.from('lecturer_handouts').insert({
          author_id: authorId, kind, file_path, link_url,
          course_code: String(f.get('course_code') || '').trim().toUpperCase(), title: String(f.get('title')).trim(),
        });
        setBusy(false);
        if (error) { if (file_path) void supabase.storage.from('course-materials').remove([file_path]); toast.error(error.message.includes('check') ? 'Use a full https:// link.' : error.message); }
        else { toast.success('Material shared.'); form.reset(); void refresh(); }
      }}>
        <div className="flex gap-2 sm:col-span-4" role="radiogroup" aria-label="Material type">
          {(['pdf', 'video', 'link'] as const).map((k) => (
            <Button key={k} type="button" size="sm" variant={kind === k ? 'default' : 'outline'} onClick={() => setKind(k)}>{k === 'pdf' ? 'PDF file' : k === 'video' ? 'Video lecture' : 'Web link'}</Button>
          ))}
        </div>
        <label className="text-xs font-semibold">Course<input name="course_code" className="field mt-2" maxLength={20} placeholder="CSC 201" /></label>
        <label className="text-xs font-semibold">Title<input name="title" className="field mt-2" required minLength={2} maxLength={160} placeholder={kind === 'video' ? 'Week 3 lecture' : 'Course outline'} /></label>
        {kind === 'pdf'
          ? <label className="text-xs font-semibold">PDF (under 20MB)<input key="file" name="file" type="file" accept="application/pdf" className="field mt-2" required /></label>
          : <label className="text-xs font-semibold">{kind === 'video' ? 'Video link' : 'Link'}<input key={kind} name="link_url" type="url" className="field mt-2" required pattern="https://.*" placeholder={kind === 'video' ? 'https://youtube.com/watch?v=…' : 'https://drive.google.com/…'} /></label>}
        <Button disabled={busy}>{busy ? 'Sharing…' : 'Share'}</Button>
      </form>}
      {!data.length ? <p className="text-sm text-muted-foreground">No materials shared yet.</p> : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {data.map((h) => <MaterialRow key={h.id} h={h} editable={editable} onRemove={async () => {
            await supabase.from('lecturer_handouts').delete().eq('id', h.id);
            if (h.file_path) await supabase.storage.from('course-materials').remove([h.file_path]);
            void refresh();
          }} />)}
        </ul>
      )}
    </div>
  );
}
