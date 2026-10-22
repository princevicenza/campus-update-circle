export type UpdateType = "Academic Notice" | "Class Update" | "Event" | "Opportunity" | "General";
export type Status = "Confirmed" | "Unconfirmed";

export interface Update {
  id: string;
  title: string;
  summary: string;
  type: UpdateType;
  faculty: string;
  level: string;
  date: string;
  status: Status;
  source?: string;
  urgent?: boolean;
}

export const TYPES: UpdateType[] = ["Academic Notice", "Class Update", "Event", "Opportunity", "General"];
export const FACULTIES = ["General / All students", "Science", "Arts", "Technology", "Social Sciences", "Law", "Pharmacy"];
export const LEVELS = ["All levels", "100L", "200L", "300L", "400L", "500L"];

// Sample content — replace with real, verified updates.
export const UPDATES: Update[] = [
  { id: "1", title: "Second semester course registration closes Friday", summary: "Students who have not completed online course registration should do so before the portal closes at 11:59pm on Friday.", type: "Academic Notice", faculty: "General / All students", level: "All levels", date: "2026-10-22", status: "Confirmed", source: "Official portal notice", urgent: true },
  { id: "2", title: "CSC 301 lecture moved to Thursday 2pm", summary: "This week's lecture holds in the usual hall on Thursday instead of Tuesday.", type: "Class Update", faculty: "Technology", level: "300L", date: "2026-10-21", status: "Confirmed", source: "Course rep" },
  { id: "3", title: "Faculty of Arts drama night", summary: "An evening of student plays and spoken word. Free entry for all students.", type: "Event", faculty: "Arts", level: "All levels", date: "2026-10-28", status: "Confirmed" },
  { id: "4", title: "Tech internship applications open", summary: "A local startup is taking applications for a 3-month software internship. Open to 300L and above.", type: "Opportunity", faculty: "Technology", level: "400L", date: "2026-10-20", status: "Unconfirmed" },
  { id: "5", title: "Biology practical groups released", summary: "Group lists for BIO 201 practicals are now on the departmental notice board.", type: "Class Update", faculty: "Science", level: "200L", date: "2026-10-19", status: "Confirmed", source: "Department notice board" },
  { id: "6", title: "Moot court competition — registration", summary: "Teams of three can register for the inter-level moot court competition.", type: "Event", faculty: "Law", level: "All levels", date: "2026-11-04", status: "Confirmed" },
  { id: "7", title: "Library extends weekend hours during exams", summary: "Reports say the main library will stay open until 10pm on weekends. Awaiting official confirmation.", type: "General", faculty: "General / All students", level: "All levels", date: "2026-10-18", status: "Unconfirmed" },
  { id: "8", title: "Scholarship for 100L students", summary: "A foundation scholarship is open to first-year students with financial need. Deadline end of month.", type: "Opportunity", faculty: "General / All students", level: "100L", date: "2026-10-17", status: "Confirmed", source: "Foundation website" },
];

export function filterUpdates(list: Update[], f: { q?: string; type?: string; faculty?: string; level?: string }) {
  const q = f.q?.trim().toLowerCase();
  return list
    .filter((u) => !f.type || u.type === f.type)
    .filter((u) => !f.faculty || u.faculty === f.faculty)
    .filter((u) => !f.level || u.level === f.level || u.level === "All levels")
    .filter((u) => !q || (u.title + " " + u.summary).toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const formatDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
