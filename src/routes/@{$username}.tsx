import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/campus/queries';
import { StudentProfile } from '@/components/campus/StudentProfile';

export const Route = createFileRoute('/@{$username}')({
  head: ({ params }) => pageHead(`@${params.username}`, `Stories, followers and activity from @${params.username} on My Campulse.`),
  component: StudentByHandle,
});

function StudentByHandle() {
  const { username } = Route.useParams();
  const { data: id, isLoading } = useQuery({
    queryKey: ['handle-id', username.toLowerCase()],
    queryFn: async () => (await supabase.rpc('id_for_username', { handle: username })).data ?? null,
  });
  if (isLoading) return <Shell><p className="campus-container py-10 text-sm">Loading profile…</p></Shell>;
  if (!id) return <Shell><h1 className="campus-container py-10 text-2xl">No student uses @{username}.</h1></Shell>;
  return <StudentProfile id={id} />;
}
