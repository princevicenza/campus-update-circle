import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { supabase } from '@/integrations/supabase/client';
import { videoSource } from '@/lib/campus/video';

export const Route = createFileRoute('/watch/$id')({
  head: () => ({
    meta: [
      { title: 'Watch lecture — Campus Pulse' },
      { name: 'description', content: 'Watch a lecture video shared by your lecturer on Campus Pulse.' },
      { property: 'og:title', content: 'Watch lecture — Campus Pulse' },
      { property: 'og:description', content: 'Lecture videos from your lecturers, inside Campus Pulse.' },
      { property: 'og:type', content: 'video.other' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Watch,
});

function Watch() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['material', id],
    queryFn: async () => (await supabase.from('lecturer_handouts').select('*').eq('id', id).maybeSingle()).data,
  });
  const src = data ? videoSource(data.link_url) : null;
  return (
    <Shell>
      <div className="campus-container max-w-4xl">
        <button onClick={() => history.back()} className="mb-4 flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" />Back</button>
        {isLoading ? <p className="text-sm">Loading video…</p> : !data ? (
          <p className="text-sm text-muted-foreground">This video isn't available to you. Make sure you're signed in and the course is on your <Link to="/timetable" className="underline">timetable</Link>.</p>
        ) : (
          <>
            <p className="text-xs font-semibold text-primary">{data.course_code || 'Lecture video'}</p>
            <h1 className="mb-4 text-2xl">{data.title}</h1>
            <div className="aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted">
              {src?.type === 'iframe' ? <iframe src={src.src} title={data.title} className="size-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /> :
               src?.type === 'file' ? <video src={src.src} controls playsInline className="size-full" /> :
               <div className="flex size-full items-center justify-center p-6 text-center text-sm text-muted-foreground">This link can't play inside the app.</div>}
            </div>
            <a href={data.link_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"><ExternalLink className="size-3" />Open original link</a>
          </>
        )}
      </div>
    </Shell>
  );
}
