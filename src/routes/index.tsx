import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Shell, UpdateCard } from "@/components/Shell";
import { FACULTIES, LEVELS, TYPES, UPDATES, filterUpdates } from "@/lib/updates";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Campus Update — Student news, notices & class updates" },
      { name: "description", content: "One feed for campus notices, class updates, events and opportunities, filterable by faculty and level." },
      { property: "og:title", content: "Campus Update" },
      { property: "og:description", content: "Campus notices, class updates, events and opportunities in one place." },
    ],
  }),
  component: Index,
});

const sel = "rounded-sm border border-input bg-card px-3 py-2 text-sm";

function Index() {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [faculty, setFaculty] = useState("");
  const [level, setLevel] = useState("");
  const urgent = UPDATES.find((u) => u.urgent);
  const list = filterUpdates(UPDATES, { q, type, faculty, level });

  return (
    <Shell>
      {urgent && (
        <div className="mb-8 bg-primary p-5 text-primary-foreground">
          <p className="text-xs font-bold uppercase tracking-widest">Urgent notice</p>
          <h2 className="font-display mt-1 text-3xl">{urgent.title}</h2>
          <p className="mt-1 opacity-90">{urgent.summary}</p>
        </div>
      )}
      <div className="mb-4 grid gap-2 md:grid-cols-4">
        <input className={sel + " md:col-span-4"} placeholder="Search updates…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={sel} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className={sel} value={faculty} onChange={(e) => setFaculty(e.target.value)}>
          <option value="">All faculties</option>{FACULTIES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className={sel} value={level} onChange={(e) => setLevel(e.target.value === "All levels" ? "" : e.target.value)}>
          {LEVELS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <button className="rounded-sm border border-foreground px-3 py-2 text-sm font-semibold hover:bg-foreground hover:text-background" onClick={() => { setQ(""); setType(""); setFaculty(""); setLevel(""); }}>
          Clear filters
        </button>
      </div>
      <section>
        {list.length ? list.map((u) => <UpdateCard key={u.id} u={u} />) : <p className="py-10 text-center text-muted-foreground">No updates match these filters.</p>}
      </section>
    </Shell>
  );
}
