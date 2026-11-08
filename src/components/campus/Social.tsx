import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { Eye, Heart, Pencil, Share2, Trash2, UserCheck, UserPlus, UserRound, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from '@/components/campus/AuthProvider';
import { compactCount, blogSections } from '@/lib/campus/data';
import { AvatarImage } from '@/components/campus/AvatarImage';
import { MessageButton, useMemberCard } from '@/components/campus/DirectMessages';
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

/** Edit / delete controls shown only to the writer of a blog. */
export function BlogOwnerTools({ postId, authorId, title, body, section }: { postId: string; authorId: string; title: string; body: string; section: string }) {
  const { user } = useStudent();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!user || user.id !== authorId) return null;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.rpc('edit_my_blog', { post: postId, new_title: String(f.get('title')), new_body: String(f.get('body')), new_section: String(f.get('section')) });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Blog updated.');
    setEditing(false);
    void qc.invalidateQueries({ queryKey: ['campus-public'] });
  }
  async function remove() {
    if (!window.confirm('Delete this blog? Its likes and comments will be removed too. This cannot be undone.')) return;
    setBusy(true);
    const { error } = await supabase.rpc('delete_my_blog', { post: postId });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Blog deleted.');
    await qc.invalidateQueries({ queryKey: ['campus-public'] });
    void navigate({ to: '/blogs' });
  }
  return (
    <div className="mt-4">
      {!editing ? (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}><Pencil />Edit blog</Button>
          <Button size="sm" variant="outline" onClick={remove} disabled={busy} className="text-destructive"><Trash2 />Delete</Button>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-3 rounded-lg border border-border p-4">
          <select name="section" defaultValue={section || ''} required className="field" aria-label="Blog section"><option value="" disabled>Choose a section</option>{blogSections.map((s) => <option key={s}>{s}</option>)}</select>
          <input name="title" defaultValue={title} required minLength={3} maxLength={160} className="field" aria-label="Blog title" />
          <textarea name="body" defaultValue={body} required minLength={20} maxLength={20000} rows={10} className="field" aria-label="Blog content" />
          <div className="flex gap-2"><Button disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button><Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button></div>
        </form>
      )}
    </div>
  );
}

/** Followers / following lists (shared by the dashboard stats and community card). */
export function useFollowLists(userId: string) {
  return useQuery({
    queryKey: ['follow-lists', userId],
    enabled: !!userId,
    queryFn: async () => {
      const [a, b] = await Promise.all([
        supabase.from('follows').select('follower_id').eq('following_id', userId),
        supabase.from('follows').select('following_id').eq('follower_id', userId),
      ]);
      const followers = (a.data ?? []).map((r) => r.follower_id);
      const following = (b.data ?? []).map((r) => r.following_id);
      const ids = [...new Set([...followers, ...following])];
      const { data: names } = ids.length ? await supabase.rpc('student_names', { user_ids: ids }) : { data: [] };
      const byId = new Map((names ?? []).map((n) => [n.id, n]));
      const toList = (l: string[]) => l.map((id) => ({ id, name: byId.get(id)?.display_name || 'Student', avatar: byId.get(id)?.avatar_url || '' }));
      return { followers: toList(followers), following: toList(following) };
    },
  });
}

export function CommunityRow({ id, name, avatar }: { id: string; name: string; avatar: string }) {
  const { data: card } = useMemberCard(id);
  return (
    <li className="flex items-center gap-3 py-3">
      <Link to="/students/$id" params={{ id }} className="shrink-0">{avatar ? <AvatarImage path={avatar} className="size-10 rounded-full object-cover" /> : <span className="flex size-10 items-center justify-center rounded-full bg-secondary"><UserRound className="size-4 text-muted-foreground" /></span>}</Link>
      <div className="min-w-0 flex-1"><Link to="/students/$id" params={{ id }} className="block truncate text-sm font-semibold hover:text-primary">{name}</Link>{card?.username && <p className="truncate text-xs text-muted-foreground">@{card.username}</p>}</div>
      <MessageButton studentId={id} />
    </li>
  );
}

export function FollowersPanel({ userId }: { userId: string }) {
  const [tab, setTab] = useState<'followers' | 'following'>('followers');
  const { data } = useFollowLists(userId);
  const list = data?.[tab] ?? [];
  return (
    <section id="community" className="mb-6 scroll-mt-24 rounded-lg border border-border p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg"><UserCheck className="size-4 text-primary" />Your community</h2>
        <div className="flex flex-wrap gap-1">
          <Button asChild variant="outline" size="sm"><Link to="/members"><Users />Explore members</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link to="/students/$id" params={{ id: userId }}>View public profile</Link></Button>
          <WhatsAppProfileShare studentId={userId} name="" own />
        </div>
      </div>
      <div className="mb-1 flex gap-2">
        <Button size="sm" variant={tab === 'followers' ? 'default' : 'outline'} onClick={() => setTab('followers')}>{compactCount(data?.followers.length ?? 0)} Followers</Button>
        <Button size="sm" variant={tab === 'following' ? 'default' : 'outline'} onClick={() => setTab('following')}>{compactCount(data?.following.length ?? 0)} Following</Button>
      </div>
      {list.length ? (
        <ul className="divide-y divide-border">{list.map((s) => <CommunityRow key={s.id} {...s} />)}</ul>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary p-4 text-sm">
          <span className="text-muted-foreground">{tab === 'followers' ? 'No followers yet. Share your blogs and follow people to grow your circle.' : 'You are not following anyone yet.'}</span>
          <Button asChild size="sm"><Link to="/members"><Users />Find people to follow</Link></Button>
        </div>
      )}
    </section>
  );
}

/** Share a story/blog link via the phone share sheet, or copy it. */
export function ShareButton({ postId, title }: { postId: string; title: string }) {
  async function share() {
    const url = `https://mycampulse.app/stories/${postId}`;
    try {
      if (navigator.share) { await navigator.share({ title, text: `${title} — on Campulse`, url }); return; }
      await navigator.clipboard.writeText(url);
      toast.success('Link copied — share it anywhere!');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast(url);
    }
  }
  return <Button size="sm" variant="outline" onClick={share}><Share2 />Share</Button>;
}

/** Opens WhatsApp with an invite to follow a student's profile on mycampulse.app. */
export function WhatsAppProfileShare({ studentId, name, own }: { studentId: string; name: string; own?: boolean }) {
  const { data: card } = useQuery({ queryKey: ['profile-handle', studentId], queryFn: async () => (await supabase.rpc('member_card', { student: studentId })).data?.[0]?.username ?? null });
  const url = card ? `https://mycampulse.app/@${card}` : `https://mycampulse.app/students/${studentId}`;
  const text = own
    ? `Follow my profile on Campus Pulse to see my articles and campus updates 👉 ${url}`
    : `Follow ${name} on Campus Pulse 👉 ${url}`;
  async function share() {
    try {
      if (navigator.share) { await navigator.share({ title: 'Campus Pulse profile', text, url }); return; }
      await navigator.clipboard.writeText(`${text}`);
      toast.success('Profile link copied — paste it anywhere!');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast(url);
    }
  }
  return <Button size="sm" variant="outline" onClick={share}><Share2 />{own ? 'Share my profile' : 'Share profile'}</Button>;
}
