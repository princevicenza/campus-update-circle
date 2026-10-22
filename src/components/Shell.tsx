import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { Update } from "@/lib/updates";
import { formatDate } from "@/lib/updates";

const nav = [
  { to: "/", label: "Updates" },
  { to: "/events", label: "Events" },
  { to: "/submit", label: "Submit" },
  { to: "/about", label: "About" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b-4 border-foreground">
        <div className="mx-auto max-w-5xl px-4 pt-6 pb-3">
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Student-run · Not an official university site</p>
          <Link to="/" className="font-display block text-5xl leading-none md:text-7xl">Campus Update</Link>
          <nav className="mt-4 flex gap-5 text-sm font-semibold uppercase tracking-wider">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} activeOptions={{ exact: true }} className="border-b-2 border-transparent pb-1 hover:border-primary [&.active]:border-primary [&.active]:text-primary">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Campus Update is an independent student information site. Always check official sources for time-sensitive notices.
      </footer>
    </div>
  );
}

export function UpdateCard({ u }: { u: Update }) {
  return (
    <article className="border-b border-border py-5">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
        <span className="text-primary">{u.type}</span>
        <span className="text-muted-foreground">· {u.faculty} · {u.level} · {formatDate(u.date)}</span>
        <span className={u.status === "Confirmed" ? "rounded-sm bg-secondary px-2 py-0.5 text-secondary-foreground" : "rounded-sm bg-accent px-2 py-0.5 text-accent-foreground"}>
          {u.status}
        </span>
      </div>
      <h3 className="font-display text-2xl leading-tight">{u.title}</h3>
      <p className="mt-1 text-muted-foreground">{u.summary}</p>
      {u.source && <p className="mt-1 text-xs text-muted-foreground">Source: {u.source}</p>}
    </article>
  );
}
