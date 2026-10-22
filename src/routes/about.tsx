import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Campus Update" },
      { name: "description", content: "Who runs Campus Update, how updates are reviewed, and how to request corrections." },
      { property: "og:title", content: "About — Campus Update" },
      { property: "og:description", content: "Who runs Campus Update and how updates are reviewed." },
    ],
  }),
  component: () => (
    <Shell>
      <div className="max-w-2xl space-y-5">
        <h1 className="font-display text-4xl">About Campus Update</h1>
        <p>Campus Update is a student-run information site. We are not affiliated with or endorsed by the university administration.</p>
        <h2 className="font-display text-2xl">How updates are reviewed</h2>
        <p className="text-muted-foreground">Editors check each submission's source, date, audience and wording. Updates are labelled <b>Confirmed</b> when backed by an official source, or <b>Unconfirmed</b> when still awaiting verification.</p>
        <h2 className="font-display text-2xl">Corrections & privacy</h2>
        <p className="text-muted-foreground">Spotted an error or want something removed? Use the Submit page and mention the headline. We correct or remove outdated information promptly.</p>
      </div>
    </Shell>
  ),
});
