import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, CalendarClock, Mail, Megaphone, School } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/lecturer-portal')({
  head: () => pageHead('Lecturer portal', 'Verified lecturers post course notices, share materials in lecture rooms and set official class times on Campulse.'),
  component: LecturerPortal,
});

function LecturerPortal() {
  const { user } = useStudent();
  const { data: isLecturer, isLoading } = useQuery({
    queryKey: ['is-lecturer', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('user_roles').select('role').eq('user_id', user!.id).in('role', ['lecturer', 'admin']);
      return (data ?? []).length > 0;
    },
  });
  const tools = [
    { icon: School, title: 'Course rooms', text: 'Pin official notices and share slides or PDFs with your students.', to: '/lecture-room' as const },
    { icon: CalendarClock, title: 'Class timetable', text: 'Set official lecture times and venues. Students get bell reminders.', to: '/timetable' as const },
    { icon: Megaphone, title: 'Announcements', text: 'Send a notice to the editorial desk for the campus feed.', to: '/submit' as const },
  ];
  return (
    <Shell>
      <section className="campus-container py-10">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">For lecturers</p>
        <h1 className="mt-2 text-4xl">Lecturer portal.</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">A verified space for lecturers to reach students directly — no more second-hand WhatsApp messages.</p>

        {user && isLecturer ? (
          <>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary"><BadgeCheck className="size-4" />You are a verified lecturer</p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {tools.map((t) => (
                <Link key={t.title} to={t.to} className="rounded-lg border border-border p-5 hover:border-primary">
                  <t.icon className="size-6 text-primary" />
                  <h2 className="mt-3 text-lg">{t.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{t.text}</p>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-8 max-w-2xl rounded-lg border border-border p-6">
            <h2 className="flex items-center gap-2 text-xl"><BadgeCheck className="size-5 text-primary" />How to get verified</h2>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
              <li>Create an account or sign in.</li>
              <li>On your Account page, apply for verification and choose <strong>Lecturer</strong>.</li>
              <li>The site administrator reviews your application personally.</li>
            </ol>
            <div className="mt-4 rounded-md border border-primary/40 bg-primary/5 p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold"><Mail className="size-4 text-primary" />Official email required</p>
              <p className="mt-1 text-muted-foreground">Only official university emails (for example name@oauife.edu.ng) will be verified. Personal emails such as Gmail or Yahoo will not be approved.</p>
            </div>
            <div className="mt-5">
              {isLoading && user ? null : user
                ? <Button asChild><Link to="/account">Apply on my Account page</Link></Button>
                : <Button asChild><Link to="/auth">Sign in to apply</Link></Button>}
            </div>
          </div>
        )}
      </section>
    </Shell>
  );
}
