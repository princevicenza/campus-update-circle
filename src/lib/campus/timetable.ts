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
};

export type Alert = { entry: TimetableEntry; kind: 'soon' | 'start'; key: string };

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

/** Alerts whose ring moment falls in (prev, now]: 30 min before and at start. */
export function dueAlerts(entries: TimetableEntry[], prev: Date, now: Date): Alert[] {
  const out: Alert[] = [];
  for (const e of entries) {
    if (e.day_of_week !== now.getDay()) continue;
    const start = startOn(e, now);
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
    if (e.scope === 'class') return e.department === me.department && e.level === me.level && !hidden.has(e.id);
    return false;
  });
}
