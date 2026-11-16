import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, CalendarClock, ClipboardCheck, Clock, FileText, Mail, Megaphone, Radio, School, Swords } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { Handouts, LecturerNotices, NoticeComposer, OfficeHoursForm, TeachingSchedule } from '@/components/campus/LecturerDesk';
import { LiveClassDesk } from '@/components/campus/LiveClassDesk';
import { AssessmentDesk } from '@/components/campus/AssessmentDesk';

export const Route = createFileRoute('/lecturer-portal')({
  head: () => pageHead('Lecturer portal', 'Verified lecturers host live classes, post instant course notices, manage teaching schedules, office hours and course materials on My Campulse.'),
  component: LecturerPortal,
});

function Section({ id, icon: Icon, title, children }: { id: string; icon: typeof School; title: string; children: React.ReactNode }) {
  return <section id={id} className="mt-12 scroll-mt-24"><h2 className="flex items-center gap-2 text-2xl"><Icon className="size-6 text-primary" />{title}</h2><div className="mt-4">{children}</div></section>;
}

function LecturerPortal() {
  const { user } = useStudent();
  const { data, isLoading } = useQuery({
    queryKey: ['lecturer-desk', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [roles, profile] = await Promise.all([
        supabase.from('user_roles').select('role').eq('user_id', user!.id).in('role', ['lecturer', 'admin']),
        supabase.from('profiles').select('display_name,account_type,staff_title').eq('id', user!.id).single(),
      ]);
      return { verified: (roles.data ?? []).length > 0, profile: profile.data };
    },
  });
  const name = [data?.profile?.staff_title, data?.profile?.display_name].filter(Boolean).join(' ');
  return (
    <Shell>
      <section className="campus-container py-10">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">For lecturers</p>
        <h1 className="mt-2 text-4xl">Lecturer portal.</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">A verified space for lecturers to reach undergraduate students directly — no more second-hand WhatsApp messages.</p>

        {user && data?.verified ? (
          <>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary"><BadgeCheck className="size-4" />Verified lecturer{name ? ` · ${name}` : ''}</p>
            <nav className="mt-6 flex flex-wrap gap-2 text-sm">
              {[['#live', 'Live classes'], ['#tests', 'Tests & exams'], ['#battle', 'Live quiz battle'], ['#announce', 'Announcements'], ['#schedule', 'Teaching schedule'], ['#office', 'Office hours'], ['#materials', 'Materials']].map(([h, l]) => <a key={h} href={h} className="rounded-full border border-border px-3 py-1 hover:border-primary">{l}</a>) }
              <Link to="/lecture-room" search={{ join: undefined, room: undefined, circles: undefined }} className="rounded-full border border-border px-3 py-1 hover:border-primary">Course rooms</Link>
            </nav>
            <Section id="live" icon={Radio} title="Live Class Sessions">
              <LiveClassDesk userId={user.id} />
            </Section>
            <Section id="tests" icon={ClipboardCheck} title="Tests, exams & grades">
              <AssessmentDesk userId={user.id} authorName={name || 'Verified lecturer'} />
            </Section>
            <Section id="battle" icon={Swords} title="Live quiz battle">
              <div className="rounded-lg border bg-card p-4 text-sm"><p className="text-muted-foreground">Run a Kahoot-style quiz in class. Paste your own questions or let AI draft them, share the room code, control each question, then download the scores.</p>
                <Button asChild className="mt-3"><Link to="/battle" search={{}}>Host a live battle</Link></Button></div>
            </Section>
            <Section id="announce" icon={Megaphone} title="Official announcements">
              <NoticeComposer userId={user.id} authorName={name || 'Verified lecturer'} />
              <h3 className="mb-3 mt-6 text-sm font-bold">Your published notices</h3>
              <LecturerNotices authorId={user.id} canDelete />
            </Section>
            <Section id="schedule" icon={CalendarClock} title="My Teaching Schedule & Venues">
              <TeachingSchedule userId={user.id} />
            </Section>
            <Section id="office" icon={Clock} title="Office hours & consultation">
              <OfficeHoursForm userId={user.id} />
            </Section>
            <Section id="materials" icon={FileText} title="Course materials">
              <Handouts authorId={user.id} editable />
            </Section>
          </>
        ) : (
          <>
            <div className="mt-8 max-w-2xl rounded-lg border border-border p-6">
              <h2 className="flex items-center gap-2 text-xl"><BadgeCheck className="size-5 text-primary" />How to get verified</h2>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
                <li>Create an account and choose <strong>I am a lecturer</strong>.</li>
                <li>On your Account page, apply for verification as <strong>Lecturer</strong>.</li>
                <li>The site administrator reviews your application personally.</li>
              </ol>
              <div className="mt-4 rounded-md border border-primary/40 bg-primary/5 p-4 text-sm">
                <p className="flex items-center gap-2 font-semibold"><Mail className="size-4 text-primary" />Official email required</p>
                <p className="mt-1 text-muted-foreground">Only official university emails (for example name@oauife.edu.ng) will be verified. Personal emails such as Gmail or Yahoo will not be approved.</p>
              </div>
              <div className="mt-5">
                {isLoading && user ? null : user
                  ? <Button asChild><Link to="/account">Apply on my Account page</Link></Button>
                  : <Button asChild><Link to="/auth">Create a lecturer account</Link></Button>}
              </div>
            </div>
            <Section id="notices" icon={Megaphone} title="Latest lecturer notices">
              <LecturerNotices limit={10} />
            </Section>
          </>
        )}
      </section>
    </Shell>
  );
}
