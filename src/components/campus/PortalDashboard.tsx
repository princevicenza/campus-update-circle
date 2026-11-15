import { LiveClassBanner } from '@/components/campus/LiveClassBanner';
import { Onboarding } from '@/components/campus/Onboarding';
import { MyCourseNotices } from '@/components/campus/LecturerDesk';
import { Link, Navigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Bell, Bookmark, CalendarClock, FileText, MessagesSquare, Settings, Sparkles, Trash2, UserRound, Inbox, PenLine } from 'lucide-react';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { SignInPrompt } from '@/components/campus/Forms';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { campusQuery, roomsQuery } from '@/lib/campus/queries';
import { dateLabel } from '@/lib/campus/data';
import { forYou, portalPath } from '@/lib/campus/portal';
import { FollowersPanel, useFollowLists } from '@/components/campus/Social';
import { AvatarImage } from '@/components/campus/AvatarImage';
import { GraduateUpdates } from '@/components/campus/GraduateUpdates';
import { DeletePostButton } from '@/components/campus/DeletePostButton';
import { MyApplications } from '@/components/campus/OpportunityApply';
import { AcademicAdviser } from '@/components/campus/AcademicAdviser';

function Section({ icon: Icon, title, action, children }: { icon: typeof Bell; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="min-w-0 border-t border-border py-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg"><Icon className="size-4 text-primary" />{title}</h2>{action}</div>{children}</section>;
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;

export function PortalDashboard({ graduate = false }: { graduate?: boolean }) {
  const { user, ready } = useStudent();
  const { data: campus } = useSuspenseQuery(campusQuery);
  const allRooms = useQuery({ ...roomsQuery, enabled: !!user }).data ?? [];
  const qc = useQueryClient();
  const { data: follows } = useFollowLists(user?.id ?? '');
  const { data, isLoading } = useQuery({
    queryKey: ['portal', user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) throw new Error('Sign in required');
      const [profile, posts, saved, notes, members, requests, roles] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase.from('posts').select('id,title,status,created_at,category').eq('author_id', user.id).order('created_at', { ascending: false }),
        supabase.from('saved_items').select('*').order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('room_members').select('room_id'),
        supabase.from('requests').select('id,kind,subject,status,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
        supabase.from('user_roles').select('role,area').eq('user_id', user.id),
      ]);
      return { profile: profile.data, posts: posts.data ?? [], saved: saved.data ?? [], notes: notes.data ?? [], roomIds: (members.data ?? []).map(m => m.room_id), requests: requests.data ?? [], roles: roles.data ?? [] };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['portal'] });
  // Greeting follows the visitor's own device clock (their time zone).
  // Set after hydration so server and browser never render different text.
  const [greeting, setGreeting] = useState('Hi');
  const [tagline, setTagline] = useState('');
  useEffect(() => {
    const now = new Date();
    const h = now.getHours();
    setGreeting(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
    // Special calendar days first, then Friday/Monday flavor, then a daily rotating line.
    const md = `${now.getMonth() + 1}-${now.getDate()}`;
    const special: Record<string, string> = {
      '1-1': 'Happy New Year — may this one be your best on campus.',
      '2-14': "Happy Valentine's Day — spread a little love today.",
      '10-1': 'Happy Independence Day, Nigeria.',
      '12-25': 'Merry Christmas — enjoy the break, you earned it.',
      '12-26': 'Happy Boxing Day — rest well.',
    };
    if (special[md]) { setTagline(special[md]); return; }
    const day = now.getDay();
    if (day === 5) { setTagline('TGIF — you made it through the week.'); return; }
    if (day === 1) { setTagline('Fresh week, fresh signal. Make it count.'); return; }
    const lines = [
      'Campus is buzzing — stay plugged in.',
      'Another day, another signal.',
      'Your campus, your story. Own today.',
      'Something is always happening — check the feed.',
      'Small steps today, big wins by semester end.',
      'Stay curious, stay connected.',
      'One day at a time — you are doing great.',
    ];
    const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
    setTagline(lines[dayOfYear % lines.length] ?? 'Stay curious, stay connected.');
  }, []);

  if (!ready || (user && isLoading)) return <Shell><p className="campus-container py-12 text-sm">Loading your portal…</p></Shell>;
  if (!user) return <Shell><div className="campus-container max-w-3xl py-12"><h1 className="mb-6 text-3xl">{graduate ? 'Graduate portal' : 'Student portal'}</h1><SignInPrompt text={graduate ? 'open your graduate portal' : 'open your student portal'} /></div></Shell>;
  if (!data) return <Shell><p className="campus-container py-12 text-sm text-destructive">Your portal could not be loaded. Please refresh.</p></Shell>;

  const p = data.profile;
  if (!graduate && p?.level === 'Graduate') return <Navigate to={portalPath(p.level)} replace />;
  if (graduate && p?.level !== 'Graduate') return <Shell><div className="campus-container py-8"><h1 className="text-3xl">Graduate portal</h1><p className="my-5 text-sm text-muted-foreground">Jobs, further study, resources and updates after school.</p><Button asChild><Link to="/account">Update your graduate profile</Link></Button><div className="mt-8"><GraduateUpdates posts={campus.posts} profile={p ?? { faculty: '', department: '', level: '' }} /></div></div></Shell>;
  const unread = data.notes.filter(n => !n.read).length;
  const rooms = allRooms.filter(r => data.roomIds.includes(r.id));
  const feed = forYou(campus.posts, p ?? { faculty: '', department: '', level: '' }).slice(0, 6);
  const reminders = data.saved.filter(s => s.remind_at && new Date(s.remind_at) > new Date()).sort((a, b) => (a.remind_at ?? '').localeCompare(b.remind_at ?? ''));
  const isArticle = (c: string) => c === 'Student stories';
  const articles = data.posts.filter(x => isArticle(x.category));
  const shownPosts = graduate ? data.posts.filter(x => !isArticle(x.category)) : data.posts;
  const openCircles = allRooms.filter(r => /circle/i.test(r.kind) && r.privacy !== 'private' && !r.locked && !data.roomIds.includes(r.id)).slice(0, 5);
  const shownRooms = graduate ? rooms.filter(r => /circle/i.test(r.kind)) : rooms;
  const incomplete = !p?.faculty || !p?.level;

  return <Shell><div className="campus-container py-8">
    <Onboarding profile={p as never} />
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="flex min-w-0 items-center gap-4">{p?.avatar_url ? <AvatarImage path={p.avatar_url} className="size-16 shrink-0 rounded-full object-cover" /> : <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-secondary"><UserRound className="size-7 text-muted-foreground" /></div>}<div><p className="text-xs font-bold uppercase text-primary">{graduate ? 'GRADUATE PORTAL' : 'STUDENT PORTAL'}</p><h1 className="mt-2 break-words text-2xl sm:text-4xl">{greeting}, {p?.display_name || (graduate ? 'Graduate' : 'Student')}.</h1>{!graduate && tagline && <p className="mt-1 text-sm font-medium text-primary">{tagline}</p>}<p className="mt-2 text-sm text-muted-foreground">{[p?.faculty, p?.department, p?.level].filter(Boolean).join(' · ') || 'Add your faculty and level to personalise your portal.'}</p>{data.roles.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{data.roles.map(r => <span key={r.role + r.area} className="rounded-sm bg-secondary px-2 py-1 text-xs capitalize">Verified {r.role.replace('_', ' ')}{r.area ? ` · ${r.area}` : ''}</span>)}</div>}</div></div>
      <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/account"><Settings /> Edit profile</Link></Button>{!graduate && <Button asChild variant="outline"><Link to="/practice">Practice & mock exams</Link></Button>}{!graduate && <Button asChild variant="outline"><Link to="/tests">Lecturer tests</Link></Button>}{!graduate && <Button asChild variant="outline"><Link to="/battle" search={{}}>Campus Battle</Link></Button>}<Button asChild><Link to="/submit">Submit a story</Link></Button></div>
    </div>
    {!graduate && <LiveClassBanner userId={user.id} />}
    {!graduate && <AcademicAdviser key={`${p?.department ?? ""}-${p?.level ?? ""}`} profileLevel={p?.level ?? null} profileDepartment={p?.department ?? null} />}
    {!graduate && <section className="mb-8"><h2 className="mb-3 text-xl">From your lecturers</h2><MyCourseNotices limit={6} /></section>}
    <MyApplications />
    {incomplete && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary p-4 text-sm"><span className="flex items-center gap-2"><UserRound className="size-4 text-primary" />Finish your profile so we can show updates for your faculty and level.</span><Button asChild size="sm"><Link to="/account">Complete profile</Link></Button></div>}
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{[['Unread alerts', unread], ['Submissions', data.posts.length], ['Saved', data.saved.length], graduate ? ['Circles', shownRooms.length] : ['Class rooms', rooms.length]].map(([l, v]) => <div key={l} className="rounded-lg border border-border p-4"><p className="text-2xl font-bold">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>)}{([['Followers', follows?.followers.length ?? 0], ['Following', follows?.following.length ?? 0]] as const).map(([l, v]) => <a key={l} href="#community" className="rounded-lg border border-border p-4 hover:border-primary"><p className="text-2xl font-bold">{v}</p><p className="text-xs text-muted-foreground">{l}</p></a>)}</div>
    {graduate && <GraduateUpdates posts={campus.posts} profile={p ?? { faculty: '', department: '', level: 'Graduate' }} />}
    <FollowersPanel userId={user.id} />
    <div className="grid gap-6 lg:grid-cols-2">
      <Section icon={Bell} title="Notifications" action={unread > 0 && <Button variant="ghost" size="sm" onClick={async () => { await supabase.from('notifications').update({ read: true }).eq('read', false); void refresh(); }}>Mark all read</Button>}>
        {data.notes.length ? <ul className="divide-y divide-border">{data.notes.slice(0, 8).map(n => <li key={n.id} className="flex items-start gap-3 py-3"><span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-border' : 'bg-primary'}`} /><div className="min-w-0 flex-1"><a href={n.link || '/portal'} onClick={() => { if (!n.read) void supabase.from('notifications').update({ read: true }).eq('id', n.id).then(refresh); }} className="text-sm font-semibold hover:text-primary">{n.title}</a><p className="truncate text-xs text-muted-foreground">{n.body} · {dateLabel(n.created_at)}</p></div></li>)}</ul> : <Empty>No alerts yet. You'll hear here when a submission is reviewed or someone replies to your story.</Empty>}
      </Section>
      {!graduate && <Section icon={Sparkles} title="For your faculty & level" action={<Button asChild variant="link" size="sm"><Link to="/">All updates</Link></Button>}>
        {feed.length ? <ul className="divide-y divide-border">{feed.map(post => <li key={post.id} className="py-3"><Link to="/stories/$id" params={{ id: post.id }} className="text-sm font-semibold hover:text-primary">{post.title}</Link><p className="text-xs text-muted-foreground">{post.category} · {post.faculty || 'Campus-wide'}{post.level ? ` · ${post.level}` : ''} · {dateLabel(post.created_at)}</p></li>)}</ul> : <Empty>No updates for your faculty or level yet. Check back soon.</Empty>}
      </Section>
      }
      <Section icon={CalendarClock} title="Upcoming reminders">
        {reminders.length ? <ul className="divide-y divide-border">{reminders.map(s => <li key={s.id} className="py-3"><Link to="/stories/$id" params={{ id: s.item_id }} className="text-sm font-semibold hover:text-primary">{s.title}</Link><p className="text-xs text-muted-foreground">{new Date(s.remind_at ?? '').toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p></li>)}</ul> : <Empty>Save an upcoming event and it will appear here with its date.</Empty>}
      </Section>
      <Section icon={Bookmark} title="Saved stories">
        {data.saved.length ? <ul className="divide-y divide-border">{data.saved.map(s => <li key={s.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><Link to="/stories/$id" params={{ id: s.item_id }} className="text-sm font-semibold hover:text-primary">{s.title}</Link><p className="text-xs text-muted-foreground">{s.category} · saved {dateLabel(s.created_at)}</p></div><Button variant="ghost" size="icon" aria-label="Remove from saved" onClick={async () => { const { error } = await supabase.from('saved_items').delete().eq('id', s.id); if (error) toast.error(error.message); else { void refresh(); void qc.invalidateQueries({ queryKey: ['saved'] }); } }}><Trash2 /></Button></li>)}</ul> : <Empty>Tap Save on any story to keep it here.</Empty>}
      </Section>
      {graduate && <Section icon={PenLine} title="My articles & blogs" action={<Button asChild variant="link" size="sm"><Link to="/submit">Write an article</Link></Button>}>
        {articles.length ? <ul className="divide-y divide-border">{articles.map(post => <li key={post.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1">{post.status === 'published' ? <Link to="/stories/$id" params={{ id: post.id }} className="block truncate text-sm font-semibold hover:text-primary">{post.title}</Link> : <p className="truncate text-sm font-semibold">{post.title}</p>}<p className="text-xs text-muted-foreground">{dateLabel(post.created_at)}</p></div><span className={`rounded-sm px-2 py-1 text-xs capitalize ${post.status === 'published' ? 'bg-success/15 text-success' : post.status === 'rejected' ? 'bg-destructive/10 text-destructive' : 'bg-secondary'}`}>{post.status === 'pending' ? 'In review' : post.status}</span><DeletePostButton postId={post.id} /></li>)}</ul> : <Empty>No articles yet. Share your career journey, advice or life after school — choose "Student stories" when you submit.</Empty>}
      </Section>}
      <Section icon={FileText} title={graduate ? 'Other submissions' : 'Your submissions'}>
        {shownPosts.length ? <ul className="divide-y divide-border">{shownPosts.map(post => <li key={post.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{post.title}</p><p className="text-xs text-muted-foreground">{post.category} · {dateLabel(post.created_at)}</p></div><span className={`rounded-sm px-2 py-1 text-xs capitalize ${post.status === 'published' ? 'bg-success/15 text-success' : post.status === 'rejected' ? 'bg-destructive/10 text-destructive' : 'bg-secondary'}`}>{post.status === 'pending' ? 'In review' : post.status}</span><DeletePostButton postId={post.id} /></li>)}</ul> : <Empty>No submissions yet. <Link to="/submit" className="text-primary underline">Share your first story</Link>.</Empty>}
      </Section>
      <Section icon={MessagesSquare} title={graduate ? 'Alumni & professional circles' : 'Your class rooms'} action={<Button asChild variant="link" size="sm"><Link to="/lecture-room">{graduate ? 'Find or start a circle' : 'Lecture Room'}</Link></Button>}>
        {graduate && !shownRooms.length ? <Empty>Join or start a circle for NYSC prep, professional exams (ICAN, Bar finals), job hunting or industry networking. In the Lecture Room, create a space and pick "Alumni circle" or "Professional circle".</Empty> : shownRooms.length ? <ul className="divide-y divide-border">{shownRooms.map(r => <li key={r.id} className="py-3"><Link to="/lecture-room" className="text-sm font-semibold hover:text-primary">{r.name}</Link><p className="text-xs text-muted-foreground">{[r.kind, r.faculty, r.level].filter(Boolean).join(' · ')}</p></li>)}</ul> : <Empty>You haven't joined any class rooms yet.</Empty>}
      </Section>
      {graduate && <Section icon={MessagesSquare} title="Open circles you can join" action={<Button asChild variant="link" size="sm"><Link to="/lecture-room" search={{ circles: true }}>See all circles</Link></Button>}>
        {openCircles.length ? <ul className="divide-y divide-border">{openCircles.map(r => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{r.name}</p><p className="text-xs text-muted-foreground">{[r.kind, r.faculty, r.level].filter(Boolean).join(' · ')}</p></div><Button asChild size="sm" variant="outline"><Link to="/lecture-room" search={{ room: r.id }}>View</Link></Button></li>)}</ul> : <Empty>No open circles yet. Be the first to start one for NYSC prep or professional exams.</Empty>}
      </Section>}
      <Section icon={Inbox} title="Your messages & questions">
        {data.requests.length ? <ul className="divide-y divide-border">{data.requests.map(r => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{r.subject}</p><p className="text-xs text-muted-foreground">{r.kind} · {dateLabel(r.created_at)}</p></div><span className="rounded-sm bg-secondary px-2 py-1 text-xs capitalize">{r.status}</span></li>)}</ul> : <Empty>Messages, reports and questions you send will show here with their status.</Empty>}
      </Section>
    </div>
  </div></Shell>;
}
