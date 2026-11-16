import {createFileRoute} from '@tanstack/react-router';
import {Inquiry} from '@/components/campus/Forms';
import {pageHead} from '@/lib/campus/queries';
export const Route=createFileRoute('/contact')({head:()=>pageHead('Contact My Campulse','Send a question, partnership idea, or directory listing request to the team.'),component:()=> <Inquiry kind="Contact" title="Contact My Campulse" description="Send a question, partnership idea, or directory listing request to the team."/>});
