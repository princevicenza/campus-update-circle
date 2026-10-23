import { queryOptions } from '@tanstack/react-query';
import { getCampusData } from './public.functions';
export const campusQuery=queryOptions({queryKey:['campus-public'],queryFn:()=>getCampusData(),staleTime:30_000});
export const pageHead=(title:string,description:string)=>({meta:[{title:`${title} — Campus Pulse`},{name:'description',content:description},{property:'og:title',content:`${title} — Campus Pulse`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]});
