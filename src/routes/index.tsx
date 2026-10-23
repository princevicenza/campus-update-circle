import { createFileRoute } from '@tanstack/react-router';
import { Feed } from '@/components/campus/Feed';
import { campusQuery,pageHead } from '@/lib/campus/queries';
export const Route=createFileRoute('/')({head:()=>pageHead('Campus Pulse | The Student Signal','Independent OAU student news, events, opportunities and class conversations.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:Feed});
