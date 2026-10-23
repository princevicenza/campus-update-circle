import {createFileRoute} from '@tanstack/react-router';
import {Inquiry} from '@/components/campus/Forms';
import {pageHead} from '@/lib/campus/queries';
export const Route=createFileRoute('/contact')({head:()=>pageHead('Contact Campus Pulse','Send a question, partnership idea, or directory listing request to the team.'),component:()=> <Inquiry kind="Contact" title="Contact Campus Pulse" description="Send a question, partnership idea, or directory listing request to the team."/>});
