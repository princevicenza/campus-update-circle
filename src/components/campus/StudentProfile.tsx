import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { UserRound } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { supabase } from '@/integrations/supabase/client';
import { compactCount, dateLabel } from '@/lib/campus/data';
import { VerifiedBadge, useVerifiedRoles } from '@/components/campus/VerifiedBadge';
import { AvatarImage } from '@/components/campus/AvatarImage';
import { CommunityRow, FollowButton, ViewCount, WhatsAppProfileShare, useFollowLists } from '@/components/campus/Social';
import { BlockReportButtons, MessageButton, useMemberCard } from '@/components/campus/DirectMessages';

function PeoplePanel({ userId, tab }: { userId: string; tab: 'followers' | 'following' }) {
  const { data, isLoading } = useFollowLists(userId);
  const list = data?.[tab] ?? [];
  return (
    <div className="mt-3 rounded-lg border border-border p-4">
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : list.length ? (
        <ul className="divide-y divide-border">{list.map((s) => <CommunityRow key={s.id} {...s} />)}</ul>
      ) : (
        <p className="text-sm text-muted-foreground">{tab === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</p>
      )}
    </div>
  );
}

export function StudentProfile({ id }: { id: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn: async () => {
      const [profile, posts] = await Promise.all([
        supabase.rpc('student_profile', { student: id }),
        supabase.from('posts').select('id,title,category,created_at,views').eq('author_id', id).eq('status', 'published').order('created_at', { ascending: false }).limit(50),
      ]);
      return { profile: profile.data?.[0] ?? null, posts: posts.data ?? [] };
    },
  });
  const badges = useVerifiedRoles([id]);
  const { data: card } = useMemberCard(id);
  const [people, setPeople] = useState<'followers' | 'following' | null>(null);
  const p = data?.profile;
  const toggle = (tab: 'followers' | 'following') => setPeople((cur) => (cur === tab ? null : tab));
  return (
    <Shell>
      <div className="campus-container max-w-3xl py-10">
        {isLoading ? <p className="text-sm">Loading profile…</p> : !p ? <h1 className="text-2xl">This student profile is not available.</h1> : <>
          <div className="flex flex-wrap items-center gap-5">
            {p.avatar_url ? <AvatarImage path={p.avatar_url} className="size-20 rounded-full object-cover" /> : <div className="flex size-20 items-center justify-center rounded-full bg-secondary"><UserRound className="size-9 text-muted-foreground" /></div>}
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl">{p.display_name}<VerifiedBadge roles={badges[id]} /></h1>
              <p className="mt-1 text-sm text-muted-foreground">{[p.faculty, p.department, p.level].filter(Boolean).join(' · ') || 'OAU student'}</p>
            </div>
            <div className="flex flex-wrap gap-2"><FollowButton studentId={id} /><MessageButton studentId={id} /><WhatsAppProfileShare studentId={id} name={p.display_name} /></div>
          </div>
          {card?.username && <p className="mt-2 text-sm text-muted-foreground">@{card.username}</p>}
          <div className="mt-2"><BlockReportButtons studentId={id} /></div>
          <dl className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-5">
            <button type="button" onClick={() => toggle('followers')} aria-pressed={people === 'followers'} className={`rounded-lg border p-3 text-center transition-colors hover:border-primary ${people === 'followers' ? 'border-primary bg-secondary' : 'border-border'}`}>
              <dt className="text-[10px] uppercase text-muted-foreground">Followers</dt>
              <dd className="mt-1 text-xl font-bold">{compactCount(Number(p.followers))}</dd>
            </button>
            <button type="button" onClick={() => toggle('following')} aria-pressed={people === 'following'} className={`rounded-lg border p-3 text-center transition-colors hover:border-primary ${people === 'following' ? 'border-primary bg-secondary' : 'border-border'}`}>
              <dt className="text-[10px] uppercase text-muted-foreground">Following</dt>
              <dd className="mt-1 text-xl font-bold">{compactCount(Number(p.following))}</dd>
            </button>
            <a href="#stories" className="rounded-lg border border-border p-3 text-center transition-colors hover:border-primary">
              <dt className="text-[10px] uppercase text-muted-foreground">Stories</dt>
              <dd className="mt-1 text-xl font-bold">{compactCount(Number(p.stories))}</dd>
            </a>
            <div className="rounded-lg border border-border p-3 text-center">
              <dt className="text-[10px] uppercase text-muted-foreground">Likes</dt>
              <dd className="mt-1 text-xl font-bold">{compactCount(Number(p.likes))}</dd>
            </div>
            <div className="rounded-lg border border-border p-3 text-center">
              <dt className="text-[10px] uppercase text-muted-foreground">Views</dt>
              <dd className="mt-1 text-xl font-bold">{compactCount(Number(p.views))}</dd>
            </div>
          </dl>
          {people && <PeoplePanel userId={id} tab={people} />}
          <h2 id="stories" className="mb-2 mt-10 scroll-mt-24 text-xl">Published stories</h2>
          {data.posts.length ? data.posts.map((s) => (
            <Link key={s.id} to="/stories/$id" params={{ id: s.id }} className="block border-b border-border py-4 hover:text-primary">
              <p className="text-[10px] font-bold uppercase text-primary">{s.category}</p>
              <h3 className="mt-1 text-base">{s.title}</h3>
              <p className="mt-1 flex gap-3 text-xs text-muted-foreground">{dateLabel(s.created_at)}<ViewCount views={s.views} /></p>
            </Link>
          )) : <p className="text-sm text-muted-foreground">No published stories yet.</p>}
        </>}
      </div>
    </Shell>
  );
}
