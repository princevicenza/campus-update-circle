import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { CalendarDays, Briefcase, ArrowUpRight, Search, GraduationCap, MapPin, ChevronDown } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { PageIntro } from './Forms';
import { campusQuery } from '@/lib/campus/queries';
import { directory, dateLabel } from '@/lib/campus/data';
import { opportunitiesFor, isClosed } from '@/lib/campus/portal';
import { useStudent } from './AuthProvider';
import { GatedLinkButton } from './ReadingGate';
import { ShareButton } from './Social';

export function Listings({ type, graduate = false }: { type: 'Events' | 'Opportunities'; graduate?: boolean }) {
  const { data } = useSuspenseQuery(campusQuery);
  const [q, setQ] = useState('');
  const [past, setPast] = useState(false);
  const { user } = useStudent();
  const audiencePosts = type === 'Opportunities' ? opportunitiesFor(data.posts, graduate ? 'graduate' : 'undergraduate') : data.posts;
  const label = type === 'Events' ? 'events' : graduate ? 'graduate opportunities' : 'undergraduate opportunities';
  const list = audiencePosts.filter(
    (p) =>
      p.category === type &&
      (p.title + ' ' + p.body).toLowerCase().includes(q.toLowerCase()) &&
      (past ? isClosed(p) : !isClosed(p))
  );
  const Icon = type === 'Events' ? CalendarDays : Briefcase;
  return (
    <Shell>
      <div className="campus-container">
        <PageIntro
          eyebrow="THE STUDENT SIGNAL"
          title={type === 'Events' ? 'On the campus calendar.' : graduate ? 'Graduate opportunities' : 'Undergraduate opportunities'}
          description={
            type === 'Events'
              ? 'Meetups, performances, student initiatives, and the dates that matter.'
              : graduate ? 'Jobs, graduate programmes, postgraduate scholarships and opportunities after school.' : 'Internships, scholarships and opportunities while you are still studying.'
          }
        />
        {type === 'Opportunities' && <nav aria-label="Opportunity pages" className="mb-6 flex flex-wrap gap-2"><Button asChild variant={graduate ? 'outline' : 'default'}><Link to="/opportunities">Undergraduate opportunities</Link></Button><Button asChild variant={graduate ? 'default' : 'outline'}><Link to="/graduate-opportunities">Graduate opportunities</Link></Button>{graduate && <Button asChild variant="ghost"><Link to="/graduate-portal">Graduate portal <ArrowUpRight /></Link></Button>}</nav>}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative w-full min-w-0 sm:flex-1">
            <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
            <input
              className="field pl-10!"
              aria-label={`Search ${label}`}
              placeholder={`Search ${label}…`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="flex gap-1" role="group" aria-label="Show open or past">
            <Button size="sm" variant={past ? 'outline' : 'default'} onClick={() => setPast(false)}>{type === 'Events' ? 'Upcoming' : 'Open'}</Button>
            <Button size="sm" variant={past ? 'default' : 'outline'} onClick={() => setPast(true)}>{type === 'Events' ? 'Past events' : 'Closed'}</Button>
          </div>
          <Button asChild>
            <Link to="/submit">
              Submit {type === 'Events' ? 'an event' : 'an opportunity'} <ArrowUpRight />
            </Link>
          </Button>
        </div>
        {list.length ? (
          <div className="grid gap-5 md:grid-cols-3">
            {list.map((p) => (
              <div key={p.id} className="flex flex-col overflow-hidden rounded-lg border border-border">
                {p.image_url && (
                  <Link to="/stories/$id" params={{ id: p.id }}>
                    <img src={`/api/public/post-image/${p.image_url}`} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
                  </Link>
                )}
                <Link to="/stories/$id" params={{ id: p.id }} className="block flex-1 p-6">
                {!p.image_url && <Icon className="size-6 text-primary" />}
                <p className="mt-4 text-[10px] font-bold text-primary">
                  {p.sponsored ? 'SPONSORED · ' : ''}
                  {p.faculty || 'CAMPUS-WIDE'}
                </p>
                <h2 className="mt-2 text-xl">{p.title}</h2>
                <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{p.body}</p>
                {p.event_date && (
                  <p className="mt-4 flex items-center gap-2 text-xs">
                    <CalendarDays className="size-4" />
                    {dateLabel(p.event_date)}
                    
                  </p>
                )}
                {p.deadline && (
                  <p className="mt-4 flex items-center gap-2 text-xs">
                    <CalendarDays className="size-4" />
                    Deadline: {dateLabel(p.deadline)}
                  </p>
                )}
                {isClosed(p) && <p className="mt-2 inline-block rounded-sm bg-secondary px-2 py-1 text-[10px] font-bold">{type === 'Events' ? 'Event ended' : 'Deadline passed'}</p>}
                {p.location && (
                  <p className="mt-2 flex items-center gap-2 text-xs">
                    <MapPin className="size-4" />
                    {p.location}
                  </p>
                )}
                <p className="mt-4 text-[10px] text-muted-foreground">
                  Source: {p.source} · {dateLabel(p.created_at)}
                </p>
                </Link>
                <div className="flex gap-2 px-6 pb-6">
                  {p.link_url && !isClosed(p) && <GatedLinkButton href={p.link_url} signedIn={!!user} size="sm" className="flex-1" />}
                  <ShareButton postId={p.id} title={p.title} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center">
            <Icon className="mx-auto size-10 text-primary" />
            <h2 className="mt-4 text-xl">The next signal is on its way.</h2>
            <p className="mt-3 text-sm text-muted-foreground">No published {label} match yet.</p>
          </div>
        )}
      </div>
    </Shell>
  );
}

export function Directory() {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('Faculties');
  const [open, setOpen] = useState<string[]>([]);
  const query = q.trim().toLowerCase();
  const entries = Object.entries(directory)
    .map(([faculty, departments]) => {
      const facultyMatch = faculty.toLowerCase().includes(query);
      const matching = departments.filter((d) => d.toLowerCase().includes(query));
      return {
        faculty,
        departments: query ? (facultyMatch ? departments : matching) : departments,
        show: !query || facultyMatch || matching.length > 0,
      };
    })
    .filter((e) => e.show);
  const toggle = (faculty: string) =>
    setOpen((prev) => (prev.includes(faculty) ? prev.filter((f) => f !== faculty) : [...prev, faculty]));
  return (
    <Shell>
      <div className="campus-container">
        <PageIntro
          eyebrow="FIND YOUR CORNER"
          title="Explore campus."
          description="Faculties, departments, student groups, and the places that bring the OAU community together."
        />
        <div className="mb-6 flex flex-wrap gap-2">
          {['Faculties', 'Clubs & societies', 'Campus services', 'Business directory'].map((t) => (
            <Button key={t} variant={t === tab ? 'default' : 'outline'} onClick={() => setTab(t)}>
              {t}
            </Button>
          ))}
        </div>
        {tab === 'Faculties' ? (
          <>
            <div className="sticky top-16 z-10 -mx-1 mb-6 bg-background px-1 py-2">
              <div className="relative">
                <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
                <input
                  className="field pl-10"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Find a faculty or department…"
                  aria-label="Search faculties and departments"
                />
              </div>
              {query && (
                <p className="mt-2 text-xs text-muted-foreground" role="status">
                  {entries.length} {entries.length === 1 ? 'faculty' : 'faculties'} match “{q.trim()}”
                </p>
              )}
            </div>
            {entries.length ? (
              <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
                {entries.map(({ faculty, departments }) => {
                  const expanded = query ? true : open.includes(faculty);
                  return (
                    <article key={faculty} className="rounded-lg border border-border">
                      <button
                        type="button"
                        onClick={() => toggle(faculty)}
                        aria-expanded={expanded}
                        className="flex w-full items-center gap-3 p-5 text-left"
                      >
                        <GraduationCap className="size-6 shrink-0 text-primary" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-lg font-semibold leading-snug">{faculty}</span>
                          <span className="mt-1 block text-[10px] text-muted-foreground">
                            {departments.length} departments / programmes
                          </span>
                        </span>
                        <ChevronDown
                          className={`size-5 shrink-0 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {expanded && (
                        <ul className="space-y-2 border-t border-border px-5 py-4 text-xs leading-relaxed text-muted-foreground">
                          {departments.map((d) => (
                            <li key={d}>{d}</li>
                          ))}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="border-y border-border py-16 text-center">
                <Search className="mx-auto size-8 text-primary" />
                <h2 className="mt-4 text-xl">No match for “{q.trim()}”.</h2>
                <p className="mt-3 text-sm text-muted-foreground">Try a shorter name, like “Science” or “Law”.</p>
              </div>
            )}
          </>
        ) : (
          <div className="border-y border-border py-16 text-center">
            <h2 className="text-xl">{tab}</h2>
            <p className="my-4 text-sm text-muted-foreground">Verified listings will appear here after editorial review.</p>
            <Button asChild variant="outline">
              <Link to={tab === 'Business directory' ? '/advertise' : '/contact'}>
                Request a listing <ArrowUpRight />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </Shell>
  );
}
