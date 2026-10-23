import { createFileRoute } from '@tanstack/react-router';
import { Listings } from '@/components/campus/ListPages';
import { campusQuery,pageHead } from '@/lib/campus/queries';
export const Route=createFileRoute('/events')({head:()=>pageHead('Events','Find OAU campus events, dates and locations.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:()=> <Listings type="Events"/>});
