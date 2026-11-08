import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
export const getCampusData = createServerFn({method:'GET'}).handler(async()=>{
 const key=process.env['SUPABASE_PUBLISHABLE_KEY']; const url=process.env['SUPABASE_URL'];
 if(!key || !url) throw new Error('Campus information is temporarily unavailable.');
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const headers=new Headers(init?.headers);if(key.startsWith('sb_') && headers.get('Authorization')===`Bearer ${key}`)headers.delete('Authorization');headers.set('apikey',key);return fetch(input,{...init,headers});}}});
 const nowIso=new Date().toISOString();const [posts,rooms,poll,ads]=await Promise.all([client.from('posts').select('*').eq('status','published').order('created_at',{ascending:false}).limit(100),client.from('rooms').select('*').order('created_at',{ascending:false}).limit(100),client.rpc('poll_results',{poll:'launch-priorities'}),client.from('ads').select('id,business,headline,body,image_url,link_url,placement').eq('status','active').lte('starts_at',nowIso).gt('ends_at',nowIso).limit(20)]);
 if(posts.error || poll.error){console.error(posts.error ?? poll.error);throw new Error('Campus information could not be loaded. Please try again.');}
 return {posts:posts.data ?? [],rooms:rooms.error?[]:(rooms.data ?? []),poll:poll.data ?? [],ads:ads.error?[]:(ads.data ?? [])};
});
