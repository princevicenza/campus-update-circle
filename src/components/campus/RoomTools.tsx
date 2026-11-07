import {useEffect,useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {Copy,FileText,Lock,RefreshCw,Trash2,UserCheck,UserX,Settings,Pin} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';
import {toast} from 'sonner';

type Room={id:string;name:string;privacy:string;require_approval:boolean;locked:boolean;owner_id:string};

/** Shows an uploaded room file (photo preview or download link) using a short-lived private link. */
export function RoomFile({path,name}:{path:string;name:string}){
  const [url,setUrl]=useState('');
  useEffect(()=>{void supabase.storage.from('room-files').createSignedUrl(path,3600).then(r=>setUrl(r.data?.signedUrl||''));},[path]);
  if(!url)return null;
  const isImage=/\.(png|jpe?g|gif|webp|heic)$/i.test(path);
  return isImage
    ?<a href={url} target="_blank" rel="noreferrer"><img src={url} alt={name||'Shared photo'} className="mt-2 max-h-72 rounded-md object-cover"/></a>
    :<a href={url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold text-primary"><FileText className="size-4"/>{name||'Open file'}</a>;
}

/** Uploads a file to the room's private folder. Returns the stored path. */
export async function uploadRoomFile(roomId:string,file:File){
  if(file.size>20*1024*1024)throw new Error('Files must be under 20MB.');
  const ok=file.type.startsWith('image/')||/pdf|word|officedocument|powerpoint|text\/plain/.test(file.type);
  if(!ok)throw new Error('Upload a photo, PDF, Word, PowerPoint or text file.');
  const ext=(file.name.split('.').pop()||'bin').replace(/[^a-zA-Z0-9]/g,'').toLowerCase();
  const path=`${roomId}/${crypto.randomUUID()}.${ext}`;
  const {error}=await supabase.storage.from('room-files').upload(path,file,{contentType:file.type});
  if(error)throw error;
  return path;
}

export function PinnedBoard({items}:{items:{id:string;author_name:string;body:string;file_path:string;file_name:string}[]}){
  if(!items.length)return null;
  return <div className="mb-5 space-y-3 rounded-lg border border-primary/30 bg-signal-soft p-4">
    <p className="flex items-center gap-2 text-[10px] font-bold uppercase text-primary"><Pin className="size-3"/>Pinned announcements</p>
    {items.map(m=><div key={m.id}><p className="text-xs font-bold">{m.author_name}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.body}</p>{m.file_path&&<RoomFile path={m.file_path} name={m.file_name}/>}</div>)}
  </div>;
}

/** Creator / moderator controls: invite code, approvals, lock, delete. */
export function RoomSettings({room,isOwner,onDeleted}:{room:Room;isOwner:boolean;onDeleted:()=>void}){
  const qc=useQueryClient();const [open,setOpen]=useState(false);
  const {data:code}=useQuery({queryKey:['room-invite',room.id],enabled:open,queryFn:async()=>{const {data}=await supabase.from('room_invites').select('code').eq('room_id',room.id).maybeSingle();return data?.code||'';}});
  const {data:people=[]}=useQuery({queryKey:['room-people',room.id],enabled:open,queryFn:async()=>{const {data,error}=await supabase.rpc('room_member_list',{room:room.id});if(error)throw error;return data??[];}});
  const refresh=()=>{void qc.invalidateQueries({queryKey:['campus-public']});void qc.invalidateQueries({queryKey:['room-people',room.id]});};
  async function setField(patch:Partial<Pick<Room,'privacy'|'require_approval'|'locked'>>){const {error}=await supabase.from('rooms').update(patch).eq('id',room.id);if(error)toast.error(error.message);else{toast.success('Class updated.');refresh();}}
  const pending=people.filter(p=>p.status==='pending');
  return <div className="mb-5">
    <Button variant="outline" size="sm" onClick={()=>setOpen(!open)}><Settings/>Manage class{pending.length?` · ${pending.length} waiting`:''}</Button>
    {open&&<div className="mt-3 space-y-5 rounded-lg border border-border p-4 text-sm">
      <div><p className="text-xs font-semibold">Invite code</p><div className="mt-2 flex flex-wrap items-center gap-2"><code className="rounded bg-secondary px-3 py-1.5 text-base font-bold tracking-widest">{code||'…'}</code>
        <Button size="sm" variant="ghost" onClick={()=>{void navigator.clipboard.writeText(code||'');toast.success('Invite code copied.');}}><Copy/>Copy</Button>
        <Button size="sm" variant="ghost" onClick={()=>{void navigator.clipboard.writeText(window.location.origin+'/lecture-room?join='+(code||''));toast.success('Invite link copied. Paste it in WhatsApp.');}}><Copy/>Copy invite link</Button>
        {isOwner&&<Button size="sm" variant="ghost" onClick={async()=>{const {error}=await supabase.rpc('reset_room_invite',{room:room.id});if(error)toast.error(error.message);else{toast.success('New code made. The old one no longer works.');void qc.invalidateQueries({queryKey:['room-invite',room.id]});}}}><RefreshCw/>New code</Button>}</div>
        <p className="mt-1 text-[11px] text-muted-foreground">Share this code with classmates. They enter it under "Join with invite code", or just tap the invite link.</p></div>
      {isOwner&&<div className="grid gap-3 sm:grid-cols-3">
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={room.privacy==='private'} onChange={e=>void setField({privacy:e.target.checked?'private':'public'})}/>Private (invite code only)</label>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={room.require_approval} onChange={e=>void setField({require_approval:e.target.checked})}/>Approve members first</label>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={room.locked} onChange={e=>void setField({locked:e.target.checked})}/><Lock className="size-3"/>Lock class</label>
      </div>}
      {isOwner&&<p className="text-[11px] text-muted-foreground">Locked: nobody new can join and only you and class reps can post.</p>}
      <div><p className="text-xs font-semibold">Members ({people.filter(p=>p.status==='active').length}){pending.length?` · ${pending.length} waiting for approval`:''}</p>
        <ul className="mt-2 divide-y divide-border">{people.filter(p=>p.user_id!==room.owner_id).map(p=><li key={p.user_id} className="flex items-center justify-between gap-2 py-2"><span className="text-xs">{p.display_name}{p.status==='pending'&&<span className="ml-2 text-[10px] font-bold uppercase text-primary">Waiting</span>}</span><span className="flex gap-1">
          {p.status==='pending'&&<Button size="sm" variant="outline" onClick={async()=>{const {error}=await supabase.from('room_members').update({status:'active'}).eq('room_id',room.id).eq('user_id',p.user_id);if(error)toast.error(error.message);else refresh();}}><UserCheck/>Approve</Button>}
          <Button size="sm" variant="ghost" title={p.status==='pending'?'Decline':'Remove'} onClick={async()=>{const {error}=await supabase.from('room_members').delete().eq('room_id',room.id).eq('user_id',p.user_id);if(error)toast.error(error.message);else refresh();}}><UserX/></Button></span></li>)}
          {people.length<=1&&<li className="py-2 text-xs text-muted-foreground">No other members yet.</li>}</ul></div>
      {isOwner&&<Button variant="destructive" size="sm" onClick={async()=>{if(!window.confirm(`Delete "${room.name}"? All messages and files links will be removed for everyone.`))return;const {error}=await supabase.rpc('delete_my_room',{room:room.id});if(error)toast.error(error.message);else{toast.success('Class deleted.');onDeleted();void qc.invalidateQueries({queryKey:['campus-public']});}}}><Trash2/>Delete class</Button>}
    </div>}
  </div>;
}
