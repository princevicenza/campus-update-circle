import { createFileRoute } from '@tanstack/react-router';
import { Listings } from '@/components/campus/ListPages';
import { campusQuery,pageHead } from '@/lib/campus/queries';
export const Route=createFileRoute('/opportunities')({head:()=>pageHead('Undergraduate opportunities','Discover internships, scholarships and opportunities for current OAU students.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:()=> <Listings type="Opportunities"/>});
