import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { Ban, Flag, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from '@/components/campus/AuthProvider';

/** Whether the signed-in user may start a chat with this person, plus their @username. */
export function useMemberCard(studentId: string) {
  const { user } = useStudent();
  return useQuery({
    queryKey: ['member-card', studentId, user?.id],
    queryFn: async () => {
      const { data } = await supabase.rpc('member_card', { student: studentId });
      return data?.[0] ?? null;
    },
  });
}

export function MessageButton({ studentId }: { studentId: string }) {
  const { user } = useStudent();
  const navigate = useNavigate();
  const { data } = useMemberCard(studentId);
  if (user?.id === studentId) return null;
  function go() {
    if (!user) { toast('Sign in to send messages.'); void navigate({ to: '/auth' }); return; }
    if (!data?.can_message) {
      toast(data?.dm_policy === 'nobody' ? 'This person is not accepting messages.' : 'This person only accepts messages from people they follow.');
      return;
    }
    void navigate({ to: '/messages', search: { to: studentId } });
  }
  return <Button size="sm" variant="outline" onClick={go}><MessageSquare />Message</Button>;
}

export function BlockReportButtons({ studentId, onBlocked }: { studentId: string; onBlocked?: () => void }) {
  const { user } = useStudent();
  const qc = useQueryClient();
  const { data: blocked = false } = useQuery({
    queryKey: ['blocked', studentId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('user_blocks').select('blocked_id').eq('blocker_id', user!.id).eq('blocked_id', studentId).maybeSingle();
      return !!data;
    },
  });
  if (!user || user.id === studentId) return null;
  async function toggleBlock() {
    const { error } = blocked
      ? await supabase.from('user_blocks').delete().eq('blocker_id', user!.id).eq('blocked_id', studentId)
      : await supabase.from('user_blocks').insert({ blocker_id: user!.id, blocked_id: studentId });
    if (error) { toast.error(error.message); return; }
    toast.success(blocked ? 'Unblocked.' : 'Blocked. They can no longer message you.');
    void qc.invalidateQueries({ queryKey: ['blocked', studentId] });
    void qc.invalidateQueries({ queryKey: ['member-card', studentId] });
    if (!blocked) onBlocked?.();
  }
  async function report() {
    const reason = window.prompt('Tell the moderators what happened (at least 5 characters):');
    if (!reason || reason.trim().length < 5) return;
    const { error } = await supabase.from('requests').insert({ user_id: user!.id, kind: 'Report', subject: `Member report: ${studentId}`, body: reason.trim().slice(0, 5000) });
    if (error) toast.error(error.message); else toast.success('Report sent to the moderation team.');
  }
  return (
    <div className="flex gap-1">
      <Button size="sm" variant="ghost" onClick={toggleBlock}><Ban />{blocked ? 'Unblock' : 'Block'}</Button>
      <Button size="sm" variant="ghost" onClick={report}><Flag />Report</Button>
    </div>
  );
}

/** Unread direct-message count for the header badge. */
export function useUnreadDMs() {
  const { user } = useStudent();
  return useQuery({
    queryKey: ['dm-unread', user?.id],
    enabled: !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      const { count } = await supabase.from('direct_messages').select('id', { count: 'exact', head: true }).eq('recipient_id', user!.id).eq('read', false);
      return count ?? 0;
    },
  });
}

export function MemberLink({ id, name, username }: { id: string; name: string; username?: string | null }) {
  return <Link to="/students/$id" params={{ id }} className="font-semibold hover:text-primary">{name}{username && <span className="ml-1 text-xs font-normal text-muted-foreground">@{username}</span>}</Link>;
}
