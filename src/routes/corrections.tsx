import {createFileRoute} from '@tanstack/react-router';
import {Inquiry} from '@/components/campus/Forms';
import {pageHead} from '@/lib/campus/queries';
export const Route=createFileRoute('/corrections')({head:()=>pageHead('Corrections & complaints','Flag an error, request removal, or raise a concern with our editors.'),component:()=> <Inquiry kind="Correction" title="Corrections & complaints" description="Flag an error, request removal, or raise a concern with our editors."/>});
