import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import guide from "@/lib/campus/guide-content.json";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: "User guide · My Campulse" },
      { name: "description", content: "How to use My Campulse: sign up, install the app, timetables, lecturer notices, course materials and more." },
      { property: "og:title", content: "My Campulse user guide" },
      { property: "og:description", content: "Step-by-step help for students, class reps and lecturers using My Campulse." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GuidePage,
});

function GuidePage() {
  return (
    <Shell>
      <section className="campus-container max-w-3xl py-12">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">User guide</p>
        <h1 className="mt-2 text-4xl font-extrabold">How to use My Campulse</h1>
        <p className="mt-3 text-muted-foreground">One guide for students, class reps and lecturers.</p>
        <Button asChild className="mt-5"><a href="/Campulse_User_Guide.pdf" download><Download /> Download PDF</a></Button>
        <nav className="mt-8 flex flex-wrap gap-2">
          {guide.map(s => <a key={s.id} href={`#${s.id}`} className="rounded-full border border-border px-3 py-1 text-xs font-semibold hover:text-primary">{s.title}</a>)}
        </nav>
        {guide.map((s, i) => (
          <article key={s.id} id={s.id} className="mt-10 scroll-mt-24 border-t border-border pt-8">
            <p className="text-xs font-semibold text-muted-foreground">{String(i + 1).padStart(2, "0")} · {s.who}</p>
            <h2 className="mt-1 text-2xl font-bold">{s.title}</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
              {s.steps.map((t, j) => <li key={j}>{t}</li>)}
            </ol>
          </article>
        ))}
      </section>
    </Shell>
  );
}
