import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Download, MoreVertical, Share, PlusSquare } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/install")({
  head: () => ({
    meta: [
      { title: "Get the Campus Pulse app · Campulse" },
      { name: "description", content: "Install Campus Pulse on your phone or computer in one tap. Free, safe, and always up to date." },
      { property: "og:title", content: "Get the Campus Pulse app" },
      { property: "og:description", content: "Install Campus Pulse on your phone or computer in one tap. Free, safe, and always up to date." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InstallPage,
});

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function InstallPage() {
  const [deferred, setDeferred] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as PromptEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setDeferred(null);
  };

  return (
    <Shell>
      <section className="campus-container max-w-xl py-12 text-center">
        <img src="/icon-192.png" alt="Campus Pulse app icon" width={96} height={96} className="mx-auto rounded-2xl shadow" />
        <h1 className="mt-6 text-3xl font-extrabold">Get the Campus Pulse app</h1>
        <p className="mt-2 text-sm text-muted-foreground">Free, safe, no app store needed. Updates arrive automatically.</p>

        {installed ? (
          <div className="mt-8 rounded-lg border border-border p-6">
            <CheckCircle2 className="mx-auto size-8 text-success" />
            <p className="mt-2 font-semibold">Campus Pulse is installed. Open it from your home screen.</p>
            <Button asChild className="mt-4"><Link to="/">Go to the feed</Link></Button>
          </div>
        ) : deferred ? (
          <Button size="lg" className="mt-8 h-14 w-full text-base" onClick={install}><Download /> Install Campus Pulse</Button>
        ) : ios ? (
          <ol className="mt-8 space-y-4 rounded-lg border border-border p-6 text-left text-sm">
            <li className="flex gap-3"><span className="font-bold">1.</span><span>Open this page in <strong>Safari</strong>, then tap <Share className="inline size-4" /> <strong>Share</strong> at the bottom.</span></li>
            <li className="flex gap-3"><span className="font-bold">2.</span><span>Tap <PlusSquare className="inline size-4" /> <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</span></li>
          </ol>
        ) : (
          <ol className="mt-8 space-y-4 rounded-lg border border-border p-6 text-left text-sm">
            <li className="flex gap-3"><span className="font-bold">1.</span><span>Open this page in <strong>Chrome</strong> (if you came from WhatsApp, tap <MoreVertical className="inline size-4" /> and choose "Open in Chrome").</span></li>
            <li className="flex gap-3"><span className="font-bold">2.</span><span>Tap <MoreVertical className="inline size-4" /> menu, then <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>
          </ol>
        )}

        <p className="mt-6 text-xs text-muted-foreground">Share this page: <strong>mycampulse.app/install</strong></p>
      </section>
    </Shell>
  );
}
