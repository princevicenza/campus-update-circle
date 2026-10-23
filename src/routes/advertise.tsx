import {createFileRoute} from '@tanstack/react-router';
import {Inquiry} from '@/components/campus/Forms';
import {pageHead} from '@/lib/campus/queries';
export const Route=createFileRoute('/advertise')({head:()=>pageHead('Reach the campus community.','Student-friendly businesses and opportunities, thoughtfully placed and clearly labelled.'),component:()=> <Inquiry kind="Advertising" title="Reach the campus community." description="Student-friendly businesses and opportunities, thoughtfully placed and clearly labelled."/>});
