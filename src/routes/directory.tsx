import { createFileRoute } from '@tanstack/react-router';
import { Directory } from '@/components/campus/ListPages';
import { campusQuery,pageHead } from '@/lib/campus/queries';
export const Route=createFileRoute('/directory')({head:()=>pageHead('Explore campus','Browse OAU faculties, departments and student listings.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:Directory});
