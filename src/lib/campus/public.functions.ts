import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
const emptyCampusData = () => ({ posts: [], rooms: [], poll: [], ads: [] });
const isUnavailableError = (err: unknown) => {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: unknown; message?: unknown; details?: unknown };
  const code = String(record.code ?? '');
  if (['PGRST205', 'PGRST202', '42P01', '42883'].includes(code)) return true;
  const text = `${String(record.message ?? '')} ${String(record.details ?? '')}`;
  return /fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|Could not find the (table|function)/i.test(text);
};

export const getCampusData = createServerFn({method:'GET'}).handler(async()=>{
 const key=process.env['SUPABASE_PUBLISHABLE_KEY']; const url=process.env['SUPABASE_URL'];
 if(!key || !url) return emptyCampusData();
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const headers=new Headers(init?.headers);if(key.startsWith('sb_') && headers.get('Authorization')===`Bearer ${key}`)headers.delete('Authorization');headers.set('apikey',key);return fetch(input,{...init,headers});}}});
 const nowIso=new Date().toISOString();
 try {
  const [posts,rooms,poll,ads]=await Promise.all([client.from('posts').select('*').eq('status','published').order('created_at',{ascending:false}).limit(100),client.from('rooms').select('*').order('created_at',{ascending:false}).limit(100),client.rpc('poll_results',{poll:'launch-priorities'}),client.from('ads').select('id,business,headline,body,image_url,link_url,placement').eq('status','active').lte('starts_at',nowIso).gt('ends_at',nowIso).limit(20)]);
  if(posts.error || poll.error){
   const err = posts.error ?? poll.error;
   if (isUnavailableError(err)) {
    console.warn('Supabase unavailable or unmigrated; serving local fallback campus data.');
    return emptyCampusData();
   }
   console.error(err);
   throw new Error('Campus information could not be loaded. Please try again.');
  }
  return {posts:posts.data ?? [],rooms:rooms.error?[]:(rooms.data ?? []),poll:poll.data ?? [],ads:ads.error?[]:(ads.data ?? [])};
 } catch (err) {
  if (isUnavailableError(err)) {
   console.warn('Supabase unavailable or unmigrated; serving local fallback campus data.');
   return emptyCampusData();
  }
  throw err;
 }
});
