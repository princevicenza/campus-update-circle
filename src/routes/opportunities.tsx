import { createFileRoute } from '@tanstack/react-router';
import { Listings } from '@/components/campus/ListPages';
import { campusQuery,pageHead } from '@/lib/campus/queries';
export const Route=createFileRoute('/opportunities')({head:()=>pageHead('Opportunities','Discover student internships, scholarships and jobs.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:()=> <Listings type="Opportunities"/>});
