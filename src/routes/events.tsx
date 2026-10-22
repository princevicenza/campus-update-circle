import { createFileRoute } from "@tanstack/react-router";
import { Shell, UpdateCard } from "@/components/Shell";
import { UPDATES } from "@/lib/updates";

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [
      { title: "Events — Campus Update" },
      { name: "description", content: "Upcoming campus events from every faculty." },
      { property: "og:title", content: "Events — Campus Update" },
      { property: "og:description", content: "Upcoming campus events from every faculty." },
    ],
  }),
  component: () => {
    const events = UPDATES.filter((u) => u.type === "Event").sort((a, b) => a.date.localeCompare(b.date));
    return (
      <Shell>
        <h1 className="font-display text-4xl">Upcoming events</h1>
        {events.map((u) => <UpdateCard key={u.id} u={u} />)}
      </Shell>
    );
  },
});
