import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { BellRing } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { currentPush, pushSupported, subscribePush } from '@/lib/campus/push';
import { pushTest } from '@/lib/campus/push.functions';

/** "Get class & urgent notice alerts on your phone" card. */
export function PushToggle({ userId }: { userId: string }) {
  const [state, setState] = useState<'loading' | 'unsupported' | 'off' | 'on'>('loading');
  const [busy, setBusy] = useState(false);
  const test = useServerFn(pushTest);

  useEffect(() => {
    if (!pushSupported()) { setState('unsupported'); return; }
    void currentPush().then((s) => setState(s ? 'on' : 'off'));
  }, []);

  const turnOn = async () => {
    setBusy(true);
    try {
      const s = await subscribePush();
      const { error } = await supabase.from('push_subscriptions').upsert({ ...s, user_id: userId });
      if (error) throw error;
      setState('on');
      await test().catch(() => undefined);
      toast.success('Alerts are on for this device.');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not turn on alerts.'); }
    setBusy(false);
  };
  const turnOff = async () => {
    setBusy(true);
    const s = await currentPush();
    if (s) { await supabase.from('push_subscriptions').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); }
    setState('off'); setBusy(false);
  };

  if (state === 'loading') return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
      <BellRing className="h-5 w-5 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Class & urgent notice alerts on your phone</p>
        <p className="text-xs text-muted-foreground">
          {state === 'unsupported' ? 'This browser can’t show alerts. On iPhone, install the app first (Share → Add to Home Screen), then open it and come back here.'
            : state === 'on' ? 'On for this device — rings 1 hour, 30 mins and at class start, even when the app is closed.'
            : 'Get a lock-screen alert before each class and when your lecturer posts a notice.'}
        </p>
      </div>
      {state === 'off' && <Button size="sm" disabled={busy} onClick={turnOn}>Turn on alerts</Button>}
      {state === 'on' && <Button size="sm" variant="outline" disabled={busy} onClick={turnOff}>Turn off</Button>}
    </div>
  );
}
