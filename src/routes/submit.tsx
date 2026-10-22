import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { FACULTIES, LEVELS, TYPES } from "@/lib/updates";

export const Route = createFileRoute("/submit")({
  head: () => ({
    meta: [
      { title: "Submit an update — Campus Update" },
      { name: "description", content: "Send a notice, class update or event to the Campus Update editors for review." },
      { property: "og:title", content: "Submit an update — Campus Update" },
      { property: "og:description", content: "Send a notice to the editors for review." },
    ],
  }),
  component: Submit,
});

const f = "w-full rounded-sm border border-input bg-card px-3 py-2 text-sm";

function Submit() {
  const [sent, setSent] = useState(false);
  return (
    <Shell>
      <h1 className="font-display text-4xl">Submit an update</h1>
      <p className="mt-2 text-muted-foreground">Every submission is checked by an editor before it appears. Please include a source and avoid sharing anyone's personal details.</p>
      {sent ? (
        <div className="mt-6 bg-secondary p-5 text-secondary-foreground">Thanks — your update is with the editors for review.</div>
      ) : (
        <form className="mt-6 grid gap-3 md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <input required className={f + " md:col-span-3"} placeholder="Headline" />
          <select className={f}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          <select className={f}>{FACULTIES.map((t) => <option key={t}>{t}</option>)}</select>
          <select className={f}>{LEVELS.map((t) => <option key={t}>{t}</option>)}</select>
          <textarea required rows={5} className={f + " md:col-span-3"} placeholder="Details" />
          <input className={f + " md:col-span-2"} placeholder="Source (e.g. official notice, course rep)" />
          <input type="email" className={f} placeholder="Your email (optional)" />
          <button className="rounded-sm bg-primary px-5 py-3 font-semibold text-primary-foreground hover:opacity-90 md:col-span-3 md:justify-self-start">Send for review</button>
        </form>
      )}
    </Shell>
  );
}
