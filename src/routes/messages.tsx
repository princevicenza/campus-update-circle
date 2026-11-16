import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { SignInPrompt } from '@/components/campus/Forms';
import { AvatarImage } from '@/components/campus/AvatarImage';
import { BlockReportButtons, useMemberCard } from '@/components/campus/DirectMessages';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { dateLabel } from '@/lib/campus/data';
import { notifyDirectMessage } from '@/lib/campus/email.functions';

export const Route = createFileRoute('/messages')({
  validateSearch: (s: Record<string, unknown>): { to?: string | undefined } => ({ to: typeof s['to'] === 'string' && /^[0-9a-f-]{36}$/i.test(s['to']) ? s['to'] : undefined }),
  head: () => pageHead('Messages', 'Private one-on-one conversations on My Campulse.'),
  component: Messages,
});

type DM = { id: string; sender_id: string; recipient_id: string; body: string; read: boolean; created_at: string };

function Messages() {
  const { user, ready } = useStudent();
  const { to } = Route.useSearch();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const { data: all = [] } = useQuery({
    queryKey: ['dms', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('direct_messages').select('*').or(`sender_id.eq.${user!.id},recipient_id.eq.${user!.id}`).order('created_at', { ascending: true }).limit(1000);
      if (error) throw error;
      return data as DM[];
    },
  });
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`dms-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, () => {
        void qc.invalidateQueries({ queryKey: ['dms', user.id] });
        void qc.invalidateQueries({ queryKey: ['dm-unread'] });
      }).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [user, qc]);

  const partnerIds = [...new Set([...all.map((m) => (m.sender_id === user?.id ? m.recipient_id : m.sender_id)), ...(to ? [to] : [])])];
  const { data: names = [] } = useQuery({
    queryKey: ['dm-names', partnerIds.join(',')],
    enabled: partnerIds.length > 0,
    queryFn: async () => (await supabase.rpc('student_names', { user_ids: partnerIds })).data ?? [],
  });
  const nameOf = new Map(names.map((n) => [n.id, n]));

  if (!ready) return <Shell><div className="campus-container py-10 text-sm">Loading…</div></Shell>;
  if (!user) return <Shell><div className="campus-container py-10"><SignInPrompt text="read and send messages" /></div></Shell>;

  const threads = partnerIds.map((pid) => {
    const msgs = all.filter((m) => m.sender_id === pid || m.recipient_id === pid);
    return { pid, last: msgs[msgs.length - 1], unread: msgs.filter((m) => m.recipient_id === user.id && !m.read).length };
  }).sort((a, b) => (b.last?.created_at ?? '9').localeCompare(a.last?.created_at ?? '9'));

  return (
    <Shell>
      <div className="campus-container max-w-5xl py-8">
        <h1 className="mb-6 text-3xl">Messages</h1>
        <div className="grid min-h-[60vh] gap-4 md:grid-cols-[280px_1fr]">
          <aside className={`${to ? 'hidden md:block' : ''} rounded-lg border border-border`}>
            {threads.length ? threads.map((t) => {
              const n = nameOf.get(t.pid);
              return (
                <button key={t.pid} onClick={() => void navigate({ search: { to: t.pid } })} className={`flex w-full items-center gap-3 border-b border-border p-3 text-left hover:bg-secondary ${to === t.pid ? 'bg-secondary' : ''}`}>
                  {n?.avatar_url ? <AvatarImage path={n.avatar_url} className="size-10 rounded-full object-cover" /> : <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary"><UserRound className="size-4 text-muted-foreground" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{n?.display_name || 'Member'}</span>
                    <span className="block truncate text-xs text-muted-foreground">{t.last?.body ?? 'Start the conversation'}</span>
                  </span>
                  {t.unread > 0 && <span className="rounded-full bg-primary px-2 text-[10px] font-bold text-primary-foreground">{t.unread}</span>}
                </button>
              );
            }) : <p className="p-4 text-sm text-muted-foreground">No conversations yet. Find people in <Link to="/members" className="text-primary underline">Members</Link>.</p>}
          </aside>
          {to ? <Thread me={user.id} partner={to} name={nameOf.get(to)?.display_name || 'Member'} msgs={all.filter((m) => m.sender_id === to || m.recipient_id === to)} onBack={() => void navigate({ search: { to: undefined } })} />
            : <div className="hidden items-center justify-center rounded-lg border border-border text-sm text-muted-foreground md:flex">Choose a conversation.</div>}
        </div>
      </div>
    </Shell>
  );
}

function Thread({ me, partner, name, msgs, onBack }: { me: string; partner: string; name: string; msgs: DM[]; onBack: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: card } = useMemberCard(partner);
  const end = useRef<HTMLDivElement>(null);
  const unreadIds = msgs.filter((m) => m.recipient_id === me && !m.read).map((m) => m.id).join(',');
  useEffect(() => {
    if (!unreadIds) return;
    void supabase.from('direct_messages').update({ read: true }).in('id', unreadIds.split(',')).then(() => {
      void qc.invalidateQueries({ queryKey: ['dms', me] });
      void qc.invalidateQueries({ queryKey: ['dm-unread'] });
    });
  }, [unreadIds, me, qc]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    const { data: row, error } = await supabase.from('direct_messages').insert({ sender_id: me, recipient_id: partner, body: body.slice(0, 2000) }).select('id').single();
    setBusy(false);
    if (error) { toast.error(card?.can_message === false ? 'This person is not accepting your messages.' : error.message); return; }
    if (row?.id) void notifyDirectMessage({ data: { messageId: row.id } }).catch(() => {});
    setText('');
    void qc.invalidateQueries({ queryKey: ['dms', me] });
  }
  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-border">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={onBack} aria-label="Back to conversations"><ArrowLeft /></Button>
          <Link to="/students/$id" params={{ id: partner }} className="font-semibold hover:text-primary">{name}{card?.username && <span className="ml-1 text-xs font-normal text-muted-foreground">@{card.username}</span>}</Link>
        </div>
        <BlockReportButtons studentId={partner} />
      </div>
      <div className="max-h-[55vh] flex-1 space-y-2 overflow-y-auto p-4">
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.sender_id === me ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.sender_id === me ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className="mt-1 text-[10px] opacity-70">{dateLabel(m.created_at)}</p>
            </div>
          </div>
        ))}
        {!msgs.length && <p className="text-sm text-muted-foreground">Say hello. Keep it respectful — harassment and spam can be reported.</p>}
        <div ref={end} />
      </div>
      {card && !card.can_message ? (
        <p className="border-t border-border p-3 text-xs text-muted-foreground">{card.dm_policy === 'nobody' ? 'This person is not accepting messages.' : 'You can message this person once they follow you, or after they message you.'}</p>
      ) : (
        <form onSubmit={send} className="flex gap-2 border-t border-border p-3">
          <input className="field flex-1" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Write a message…" aria-label="Message" />
          <Button disabled={busy || !text.trim()} aria-label="Send"><Send /></Button>
        </form>
      )}
    </section>
  );
}
