import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { Eye, Heart, UserCheck, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from '@/components/campus/AuthProvider';
import { compactCount } from '@/lib/campus/data';
import { notifyBlogActivity } from '@/lib/campus/email.functions';

/** Counts one view per story per browser session. */
export function useRecordView(postId: string | null) {
  useEffect(() => {
    if (!postId) return;
    const key = `campulse-viewed-${postId}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* storage blocked: still count */ }
    void (async () => {
      try { await supabase.rpc('record_post_view', { post: postId }); await notifyBlogActivity({ data: { postId, kind: 'views' } }); } catch { /* alerts are best-effort */ }
    })();
  }, [postId]);
}

export function ViewCount({ views }: { views: number }) {
  return <span className="inline-flex items-center gap-1" title={`${views} views`}><Eye className="size-3.5" aria-hidden="true" />{compactCount(views)}<span className="sr-only"> views</span></span>;
}

export function LikeButton({ postId }: { postId: string }) {
  const { user } = useStudent();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ['likes', postId, user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('post_likes').select('user_id').eq('post_id', postId);
      if (error) throw error;
      return { count: data.length, mine: !!user && data.some((l) => l.user_id === user.id) };
    },
  });
  async function toggle() {
    if (!user) { toast('Sign in to like stories.'); void navigate({ to: '/auth' }); return; }
    const { error } = data?.mine
      ? await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', user.id)
      : await supabase.from('post_likes').insert({ post_id: postId, user_id: user.id });
    if (error) toast.error(error.message);
    else if (!data?.mine) void notifyBlogActivity({ data: { postId, kind: 'like' } }).catch(() => {});
    void qc.invalidateQueries({ queryKey: ['likes', postId] });
  }
  return (
    <Button variant={data?.mine ? 'default' : 'outline'} size="sm" onClick={toggle} aria-pressed={!!data?.mine} aria-label={data?.mine ? 'Unlike story' : 'Like story'}>
      <Heart className={data?.mine ? 'fill-current' : ''} />{compactCount(data?.count ?? 0)}
    </Button>
  );
}

export function FollowButton({ studentId }: { studentId: string }) {
  const { user } = useStudent();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: following = false } = useQuery({
    queryKey: ['following', studentId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('follows').select('follower_id').eq('follower_id', user!.id).eq('following_id', studentId).maybeSingle();
      return !!data;
    },
  });
  if (user?.id === studentId) return <Button asChild variant="outline" size="sm"><Link to="/account">Edit profile</Link></Button>;
  async function toggle() {
    if (!user) { toast('Sign in to follow students.'); void navigate({ to: '/auth' }); return; }
    const { error } = following
      ? await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', studentId)
      : await supabase.from('follows').insert({ follower_id: user.id, following_id: studentId });
    if (error) toast.error(error.message);
    void qc.invalidateQueries({ queryKey: ['following', studentId] });
    void qc.invalidateQueries({ queryKey: ['student', studentId] });
  }
  return <Button size="sm" variant={following ? 'outline' : 'default'} onClick={toggle}>{following ? <><UserCheck />Following</> : <><UserPlus />Follow</>}</Button>;
}
