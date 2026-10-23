import { createFileRoute } from '@tanstack/react-router';
import { SubmitPage } from '@/components/campus/Forms';
import { campusQuery,pageHead } from '@/lib/campus/queries';
export const Route=createFileRoute('/submit')({head:()=>pageHead('Submit an update','Send your student news, notices and stories for editorial review.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:SubmitPage});
