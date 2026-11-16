import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/campus/queries';
import { StudentProfile } from '@/components/campus/StudentProfile';

export const Route = createFileRoute('/students/$id')({
  head: () => pageHead('Student profile', 'Stories, followers and activity from a My Campulse student.'),
  component: StudentById,
});

function StudentById() {
  const { id } = Route.useParams();
  return <StudentProfile id={id} />;
}
