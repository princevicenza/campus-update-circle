import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { UserRound } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { compactCount, dateLabel } from '@/lib/campus/data';
import { VerifiedBadge, useVerifiedRoles } from '@/components/campus/VerifiedBadge';
import { AvatarImage } from '@/components/campus/AvatarImage';
import { FollowButton, ViewCount, WhatsAppProfileShare } from '@/components/campus/Social';
import { BlockReportButtons, MessageButton, useMemberCard } from '@/components/campus/DirectMessages';

export const Route = createFileRoute('/students/$id')({
  head: () => pageHead('Student profile', 'Stories, followers and activity from a Campulse student.'),
  component: StudentProfile,
});

function StudentProfile() {
  const { id } = Route.useParams();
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
  const p = data?.profile;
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
            {[['Followers', p.followers], ['Following', p.following], ['Stories', p.stories], ['Likes', p.likes], ['Views', p.views]].map(([label, n]) => (
              <div key={label as string} className="rounded-lg border border-border p-3 text-center">
                <dt className="text-[10px] uppercase text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-xl font-bold">{compactCount(Number(n))}</dd>
              </div>
            ))}
          </dl>
          <h2 className="mb-2 mt-10 text-xl">Published stories</h2>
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
