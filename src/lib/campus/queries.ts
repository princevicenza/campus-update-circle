import { queryOptions } from '@tanstack/react-query';
import { getCampusData } from './public.functions';
export const campusQuery=queryOptions({queryKey:['campus-public'],queryFn:()=>getCampusData(),staleTime:30_000});
export const pageHead=(title:string,description:string)=>({meta:[{title:title.includes('My Campulse') ? title : `${title} — My Campulse`},{name:'description',content:description},{property:'og:title',content:title.includes('My Campulse') ? title : `${title} — My Campulse`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]});
// Rooms are readable only by signed-in members (RLS), so fetch them in the browser with the user's session.
export const roomsQuery=queryOptions({queryKey:['campus-public','rooms'],queryFn:async()=>{const {supabase}=await import('@/integrations/supabase/client');const {data,error}=await supabase.from('rooms').select('*').order('created_at',{ascending:false}).limit(100);if(error)throw error;return data??[];},staleTime:30_000});
