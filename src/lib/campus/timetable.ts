// Browser-safe timetable helpers shared by the Timetable page and reminder bell.
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const REMINDER_MINUTES = 30;

export type TimetableEntry = {
  id: string;
  owner_id: string;
  scope: 'class' | 'personal' | 'room' | string;
  room_id: string | null;
  course_code: string;
  title: string;
  day_of_week: number;
  start_time: string; // "HH:MM" or "HH:MM:SS"
  end_time: string;
  mode: 'physical' | 'online' | string;
  venue: string;
  note: string;
  department: string;
  level: string;
  extra_departments?: string[] | null;
};

/** Course codes compare without spaces or case: "csc 201" = "CSC201". */
export const normCode = (c: string) => (c || '').toUpperCase().replace(/\s+/g, '');

/** Departments a class or notice is sent to: the main one plus any extra departments offering the course. */
export const audienceDepartments = (x: { department: string; extra_departments?: string[] | null }) =>
  [x.department, ...(x.extra_departments ?? [])].filter(Boolean);

/** Blank department or level means everyone; otherwise the student's must be among the targets. */
export function reachesStudent(x: { department: string; level: string; extra_departments?: string[] | null }, me: { department: string; level: string }) {
  const depts = audienceDepartments(x);
  return (!depts.length || depts.includes(me.department)) && (!x.level || x.level === me.level);
}

/** A lecturer notice shows for a student when it targets their department/level or names a course on their timetable. */
export function noticeForStudent(n: { course_code: string; department: string; level: string; extra_departments?: string[] | null }, me: { department: string; level: string }, myCodes: Set<string>) {
  return (!!n.course_code && myCodes.has(normCode(n.course_code))) || reachesStudent(n, me);
}

export const HOUR_MINUTES = 60;
export type Alert = { entry: TimetableEntry; kind: 'hour' | 'soon' | 'start'; key: string };

const mins = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Start of the given entry on the same calendar day as `day` (local time). */
export function startOn(entry: TimetableEntry, day: Date) {
  const d = new Date(day);
  d.setHours(0, 0, 0, 0);
  d.setMinutes(mins(entry.start_time));
  return d;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Alerts whose ring moment falls in (prev, now]: 1 hour before, 30 min before and at start. */
export function dueAlerts(entries: TimetableEntry[], prev: Date, now: Date): Alert[] {
  const out: Alert[] = [];
  for (const e of entries) {
    if (e.day_of_week !== now.getDay()) continue;
    const start = startOn(e, now);
    const hour = new Date(start.getTime() - HOUR_MINUTES * 60_000);
    if (hour > prev && hour <= now) out.push({ entry: e, kind: 'hour', key: `${e.id}:${dayKey(now)}:hour` });
    const soon = new Date(start.getTime() - REMINDER_MINUTES * 60_000);
    if (soon > prev && soon <= now) out.push({ entry: e, kind: 'soon', key: `${e.id}:${dayKey(now)}:soon` });
    if (start > prev && start <= now) out.push({ entry: e, kind: 'start', key: `${e.id}:${dayKey(now)}:start` });
  }
  return out;
}

export function statusNow(e: TimetableEntry, now: Date): 'upcoming' | 'ongoing' | 'done' {
  const n = now.getHours() * 60 + now.getMinutes();
  if (n < mins(e.start_time)) return 'upcoming';
  if (n < mins(e.end_time)) return 'ongoing';
  return 'done';
}

export const sortByTime = (a: TimetableEntry, b: TimetableEntry) =>
  a.day_of_week - b.day_of_week || mins(a.start_time) - mins(b.start_time);

export function timeLabel(t: string) {
  const m = mins(t);
  const h = Math.floor(m / 60);
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Which entries a student follows: their class timetable minus hidden ones, their own, and rooms they belong to. */
export function myEntries(
  all: TimetableEntry[],
  me: { id: string; department: string; level: string },
  hidden: Set<string>,
  myRooms: Set<string>,
) {
  return all.filter((e) => {
    if (e.scope === 'personal') return e.owner_id === me.id;
    if (e.scope === 'room') return !!e.room_id && myRooms.has(e.room_id) && !hidden.has(e.id);
    if (e.scope === 'class') return (e.owner_id === me.id || reachesStudent(e, me)) && !hidden.has(e.id);
    return false;
  });
}

const icsDate = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
const icsText = (t: string) => t.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');

/** Weekly-repeating calendar file with alarms 1 hour and 30 minutes before each class. */
export function timetableIcs(entries: TimetableEntry[], now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Campus Pulse//Timetable//EN', 'CALSCALE:GREGORIAN'];
  for (const e of entries) {
    const first = new Date(now);
    first.setDate(now.getDate() + ((e.day_of_week - now.getDay() + 7) % 7));
    const start = startOn(e, first);
    const end = new Date(start);
    end.setHours(0, 0, 0, 0);
    end.setMinutes(mins(e.end_time));
    const where = e.mode === 'online' ? 'Online' : e.venue;
    lines.push('BEGIN:VEVENT', `UID:${e.id}@mycampulse.app`, `DTSTAMP:${icsDate(now)}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
      'RRULE:FREQ=WEEKLY', `SUMMARY:${icsText([e.course_code, e.title].filter(Boolean).join(' - '))}`, `LOCATION:${icsText(where || '')}`,
      `DESCRIPTION:${icsText(e.note || 'From your Campus Pulse timetable')}`);
    for (const m of [HOUR_MINUTES, REMINDER_MINUTES]) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(e.course_code)} in ${m === 60 ? '1 hour' : m + ' minutes'}`, `TRIGGER:-PT${m}M`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
