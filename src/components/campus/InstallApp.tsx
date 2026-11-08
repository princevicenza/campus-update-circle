import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Header button that installs Campus Pulse as an app (native prompt on Android/desktop, guide on iPhone). */
export function InstallAppButton() {
  const [deferred, setDeferred] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as PromptEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed || (!deferred && !ios)) return null;

  const install = async () => {
    if (deferred) { await deferred.prompt(); await deferred.userChoice; setDeferred(null); }
    else setGuide(true);
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={install} title="Install the Campus Pulse app">
        <Download /> <span className="hidden sm:inline">Install app</span>
      </Button>
      <Dialog open={guide} onOpenChange={setGuide}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Campus Pulse to your iPhone</DialogTitle>
            <DialogDescription>Two quick taps in Safari:</DialogDescription>
          </DialogHeader>
          <ol className="space-y-3 text-sm">
            <li className="flex items-center gap-2"><span className="font-bold">1.</span> Tap the <Share className="inline size-4" /> Share button at the bottom of Safari.</li>
            <li className="flex items-center gap-2"><span className="font-bold">2.</span> Choose <strong>"Add to Home Screen"</strong>, then tap Add.</li>
          </ol>
        </DialogContent>
      </Dialog>
    </>
  );
}
