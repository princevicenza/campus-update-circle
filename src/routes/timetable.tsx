import { LiveClassBanner } from '@/components/campus/LiveClassBanner';
import { directory, faculties, levels } from '@/lib/campus/data';
import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Trash2, EyeOff, Eye } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { PageIntro, SignInPrompt } from '@/components/campus/Forms';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/components/campus/AuthProvider';
import { PushToggle } from '@/components/campus/PushToggle';
import { supabase } from '@/integrations/supabase/client';
import { useMyTimetable, BellToggle, EntryLine, ringBell } from '@/components/campus/Timetable';
import { DAYS, sortByTime, statusNow, timetableIcs, type TimetableEntry } from '@/lib/campus/timetable';

export const Route = createFileRoute('/timetable')({
  head: () => ({
    meta: [
      { title: 'Class timetable & bell reminders — Campulse' },
      { name: 'description', content: 'Your OAU lecture timetable: class rep schedules, your electives, online lecture rooms and graduate circles, with bell reminders.' },
      { property: 'og:title', content: 'Class timetable & bell reminders — Campulse' },
      { property: 'og:description', content: 'Never miss a lecture: shared class timetables with 1-hour, 30-minute and start-time bell reminders.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: TimetablePage,
});

function TimetablePage() {
  const { user, ready } = useStudent();
  const qc = useQueryClient();
  const { data, isLoading } = useMyTimetable();
  const { data: isRep } = useQuery({
    queryKey: ['is-class-rep', user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.rpc('is_class_rep')).data === true,
  });
  const { data: isLecturer } = useQuery({
    queryKey: ['is-lecturer', user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.rpc('is_lecturer')).data === true,
  });
  const [day, setDay] = useState(() => new Date().getDay());
  const refresh = () => qc.invalidateQueries({ queryKey: ['timetable'] });
  const roomName = (id: string | null) => data?.rooms.find((r) => r.id === id)?.name;
  const graduate = data?.me.level === 'Graduate';

  const remove = async (id: string) => {
    if (!confirm('Delete this class from the timetable?')) return;
    const { error } = await supabase.from('timetable_entries').delete().eq('id', id);
    if (error) toast.error(error.message); else refresh();
  };
  const toggleHide = async (e: TimetableEntry, hide: boolean) => {
    const q = hide
      ? supabase.from('timetable_hidden').insert({ user_id: user!.id, entry_id: e.id })
      : supabase.from('timetable_hidden').delete().eq('user_id', user!.id).eq('entry_id', e.id);
    const { error } = await q;
    if (error) toast.error(error.message); else refresh();
  };

  // Entries for the class/rooms the student could follow, including hidden ones (so they can be re-added).
  const followable = (data?.all ?? []).filter((e) => e.scope !== 'personal' && data && (
    (e.scope === 'class' && e.department === data.me.department && e.level === data.me.level) ||
    (e.scope === 'room' && data.rooms.some((r) => r.id === e.room_id))
  ));
  const hiddenList = followable.filter((e) => data!.hidden.has(e.id));
  const shown = isLecturer ? (data?.all ?? []).filter((e) => e.owner_id === user?.id) : (data?.mine ?? []);
  const dayEntries = shown.filter((e) => e.day_of_week === day).sort(sortByTime);
  const today = new Date().getDay();
  const manageableRooms = (data?.rooms ?? []).filter((r) => r.owner_id === user?.id);

  return (
    <Shell>
      <div className="campus-container max-w-4xl">
        <PageIntro
          eyebrow={isLecturer ? 'LECTURER DESK' : graduate ? 'CIRCLE MEETINGS' : 'NEVER MISS A LECTURE'}
          title={isLecturer ? 'Your teaching timetable.' : graduate ? 'Your meeting schedule.' : 'Your class timetable.'}
          description={isLecturer ? 'Post the official times and venues for the courses you teach, for any department and level. Every student in that class gets it on their timetable, with bells 1 hour before, 30 minutes before and when the class starts. You get the same bells for your own lectures.' : "Class reps post the timetable for their department and level. Add your own electives or carryovers, hide courses you don't take, and get a bell 1 hour before, 30 minutes before and when each class or circle meeting starts — physical or online."}
        />
        {!ready || (user && isLoading) ? <p className="text-sm">Loading…</p> : !user ? <SignInPrompt text="see your timetable and get class reminders" /> : data && (
          <>
            {!isLecturer && (!data.me.department || !data.me.level) ? (
              <p className="mb-4 rounded-lg border border-border p-3 text-xs">Add your department and level on your account page to receive your class rep's timetable automatically.</p>
            ) : null}
            {!isLecturer && <LiveClassBanner userId={user.id} />}
            <div className="mb-4"><PushToggle userId={user.id} /></div>
            <div className="flex flex-wrap items-center gap-3"><div className="flex-1"><BellToggle /></div><Button variant="outline" size="sm" onClick={() => ringBell(2)}>Test bell</Button><Button size="sm" disabled={!shown.length} onClick={() => {
              const blob = new Blob([timetableIcs(shown)], { type: 'text/calendar' });
              const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'campulse-timetable.ics'; a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              toast.success('Open the downloaded file to add your classes to your phone calendar.');
            }}>Export to phone calendar</Button></div>
            <p className="mt-2 text-xs text-muted-foreground">Phone calendar alarms ring 1 hour and 30 minutes before each class, even when this site is closed. Export again if your timetable changes.</p>

            <div className="mt-6 flex flex-wrap gap-1" role="tablist">
              {DAYS.map((d, i) => (
                <button key={d} role="tab" aria-selected={day === i} onClick={() => setDay(i)} className={`rounded-sm px-3 py-1.5 text-xs ${day === i ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
                  {d.slice(0, 3)}{i === today ? ' · Today' : ''}
                </button>
              ))}
            </div>
            <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
              {dayEntries.length ? dayEntries.map((e) => {
                const st = day === today ? statusNow(e, new Date()) : null;
                return (
                  <li key={e.id} className="flex items-start justify-between gap-3 p-4 text-sm">
                    <EntryLine e={e} roomName={roomName(e.room_id) ?? undefined} />
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-sm bg-secondary px-2 py-0.5 text-[10px] uppercase">{isLecturer && e.scope === 'class' ? `${e.department} ${e.level}` : e.scope === 'class' ? 'Class' : e.scope === 'room' ? 'Room' : 'Mine'}</span>
                      {st && <span className="text-[10px] text-muted-foreground">{st === 'ongoing' ? 'Ongoing' : st === 'done' ? 'Done' : 'Upcoming'}</span>}
                      {e.owner_id === user.id ? (
                        <button aria-label="Delete class" onClick={() => void remove(e.id)}><Trash2 className="size-4" /></button>
                      ) : (
                        <button aria-label="I don't take this" title="I don't take this" onClick={() => void toggleHide(e, true)}><EyeOff className="size-4" /></button>
                      )}
                    </div>
                  </li>
                );
              }) : <li className="p-4 text-sm text-muted-foreground">Nothing on {DAYS[day]}.</li>}
            </ul>

            {hiddenList.length > 0 && (
              <details className="mt-4 text-sm"><summary className="cursor-pointer text-xs font-semibold">Courses you've hidden ({hiddenList.length})</summary>
                <ul className="mt-2 space-y-2">{hiddenList.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-2"><span>{e.course_code} · {DAYS[e.day_of_week]}</span><Button size="sm" variant="outline" onClick={() => void toggleHide(e, false)}><Eye /> Add back</Button></li>
                ))}</ul>
              </details>
            )}

            <AddEntry
              userId={user.id}
              me={data.me}
              isRep={!!isRep}
              isLecturer={!!isLecturer}
              rooms={manageableRooms}
              defaultDay={day}
              onDone={refresh}
            />
          </>
        )}
      </div>
    </Shell>
  );
}

function AddEntry({ userId, me, isRep, isLecturer, rooms, defaultDay, onDone }: {
  isLecturer: boolean;
  userId: string;
  me: { department: string; level: string; faculty: string };
  isRep: boolean;
  rooms: { id: string; name: string; kind: string }[];
  defaultDay: number;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(isLecturer ? 'teach' : 'personal');
  const [faculty, setFaculty] = useState<string>(me.faculty || faculties[0] || '');
  const [mode, setMode] = useState('physical');
  return (
    <form
      className="mt-10 grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        const teach = target === 'teach';
        const scope = target === 'personal' ? 'personal' : target === 'class' || teach ? 'class' : 'room';
        setBusy(true);
        const { error } = await supabase.from('timetable_entries').insert({
          owner_id: userId,
          scope,
          room_id: scope === 'room' ? target : null,
          faculty: teach ? faculty : me.faculty,
          department: teach ? String(f.get('t_department')) : scope === 'class' ? me.department : '',
          level: teach ? String(f.get('t_level')) : scope === 'class' ? me.level : '',
          course_code: String(f.get('course_code')).trim().toUpperCase(),
          title: String(f.get('title') || '').trim(),
          day_of_week: Number(f.get('day')),
          start_time: String(f.get('start')),
          end_time: String(f.get('end')),
          mode,
          venue: String(f.get('venue') || '').trim(),
          note: String(f.get('note') || '').trim(),
        });
        setBusy(false);
        if (error) toast.error(error.message.includes('check') ? 'Check the times: the end must be after the start.' : error.message);
        else { toast.success('Added to the timetable.'); (ev.target as HTMLFormElement).reset(); onDone(); }
      }}
    >
      <h2 className="text-lg sm:col-span-2">{isLecturer ? 'Add a course you teach' : 'Add a class or meeting'}</h2>
      <label className="text-xs font-semibold sm:col-span-2">Add to
        <select className="field mt-2" value={target} onChange={(e) => setTarget(e.target.value)}>
          {isLecturer && <option value="teach">A class I teach (students in that department and level get it)</option>}
          <option value="personal">My personal timetable (elective, carryover, study time)</option>
          {isRep && me.department && me.level && <option value="class">Class timetable — {me.department} {me.level} (everyone in the class gets it)</option>}
          {rooms.map((r) => <option key={r.id} value={r.id}>{/circle/i.test(r.kind) ? 'Circle' : 'Lecture room'}: {r.name} (all members get it)</option>)}
        </select>
        {!isRep && !isLecturer && <span className="mt-1 block text-[10px] font-normal text-muted-foreground">Class reps can post for the whole class. Apply for the class rep role on your account page.</span>}
      </label>
      {target === 'teach' && <>
        <label className="text-xs font-semibold">Faculty<select className="field mt-2" value={faculty} onChange={(e) => setFaculty(e.target.value)}>{faculties.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-semibold">Department<select className="field mt-2" name="t_department" key={faculty} required>{(directory[faculty] ?? []).map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-semibold sm:col-span-2">Level<select className="field mt-2" name="t_level" required>{levels.filter((l) => l !== 'Graduate').map((x) => <option key={x}>{x}</option>)}</select></label>
      </>}
      <label className="text-xs font-semibold">Course code<input className="field mt-2" name="course_code" required maxLength={20} placeholder="SOC 201 or NYSC prep" /></label>
      <label className="text-xs font-semibold">Title (optional)<input className="field mt-2" name="title" maxLength={120} placeholder="Introduction to Sociology" /></label>
      <label className="text-xs font-semibold">Day<select className="field mt-2" name="day" defaultValue={defaultDay} key={defaultDay}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>
      <label className="text-xs font-semibold">Type<select className="field mt-2" value={mode} onChange={(e) => setMode(e.target.value)}><option value="physical">Physical — on campus</option><option value="online">Online</option></select></label>
      <label className="text-xs font-semibold">Starts<input type="time" className="field mt-2" name="start" required /></label>
      <label className="text-xs font-semibold">Ends<input type="time" className="field mt-2" name="end" required /></label>
      <label className="text-xs font-semibold sm:col-span-2">{mode === 'online' ? 'Where online (optional)' : 'Venue'}<input className="field mt-2" name="venue" required={mode === 'physical'} maxLength={120} placeholder={mode === 'online' ? 'This room, Google Meet…' : 'BOOC Hall, Amphitheatre…'} /></label>
      <label className="text-xs font-semibold sm:col-span-2">Note (optional)<input className="field mt-2" name="note" maxLength={300} placeholder="Lecturer, bring course pack…" /></label>
      <div className="sm:col-span-2"><Button disabled={busy}>{busy ? 'Saving…' : 'Add to timetable'}</Button></div>
    </form>
  );
}
