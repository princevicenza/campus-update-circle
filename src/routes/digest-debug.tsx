import {createFileRoute} from '@tanstack/react-router';
import {useServerFn} from '@tanstack/react-start';
import {useEffect,useState} from 'react';
import {Shell} from '@/components/Shell';
import {checkMyDigestDelivery} from '@/lib/campus/digest-debug.functions';
import {pageHead} from '@/lib/campus/queries';

// Temporary diagnostic page — remove after debugging digest delivery.
export const Route=createFileRoute('/digest-debug')({head:()=>pageHead('Email delivery check','Diagnostic.'),component:Debug});
function Debug(){const run=useServerFn(checkMyDigestDelivery);const [out,setOut]=useState('Loading…');
useEffect(()=>{run().then(r=>setOut(JSON.stringify(r,null,2))).catch(e=>setOut('ERROR: '+(e instanceof Error?e.message:String(e))));},[run]);
return <Shell><div className="campus-container max-w-2xl py-10"><h1 className="text-2xl">Email delivery check</h1><pre className="mt-4 whitespace-pre-wrap rounded-md border border-border p-4 text-xs">{out}</pre></div></Shell>;}
