import {createFileRoute,Link,useNavigate} from '@tanstack/react-router';
import {useQuery} from '@tanstack/react-query';
import {useState} from 'react';
import {Search as SearchIcon,BookOpen,ArrowUpRight} from 'lucide-react';
import {Shell} from '@/components/Shell';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';
import {pageHead} from '@/lib/campus/queries';
import {dateLabel,blogLabel} from '@/lib/campus/data';

export const Route=createFileRoute('/search')({
  validateSearch:(s:Record<string,unknown>):{q:string}=>({q:typeof s['q']==='string'?s['q']:''}),
  head:()=>pageHead('Search My Campulse','Search stories, events, and opportunities across My Campulse.'),
  component:SearchPage});

function SearchPage(){
  const {q}=Route.useSearch();
  const navigate=useNavigate({from:'/search'});
  const [draft,setDraft]=useState(q);
  const term=q.trim();
  const {data:results=[],isFetching}=useQuery({
    queryKey:['search',term],
    enabled:term.length>=2,
    queryFn:async()=>{
      const like=`%${term.replace(/[%_,()"]/g,' ')}%`;
      const {data,error}=await supabase.from('posts').select('id,title,body,category,blog_section,faculty,sponsored,author_name,created_at,image_url')
        .eq('status','published').or(`title.ilike."${like}",body.ilike."${like}"`)
        .order('created_at',{ascending:false}).limit(50);
      if(error)throw error;
      return data??[];
    }});
  return <Shell><div className="campus-container max-w-3xl py-10">
    <p className="text-xs font-bold uppercase tracking-wider text-primary">FIND YOUR SIGNAL</p>
    <h1 className="mt-2 text-3xl sm:text-4xl">Search My Campulse.</h1>
    <p className="mt-3 text-sm text-muted-foreground">Stories, events, opportunities, and blogs — everything published on campus.</p>
    <form className="mt-6 flex gap-2" onSubmit={e=>{e.preventDefault();void navigate({search:{q:draft}});}}>
      <div className="relative flex-1">
        <SearchIcon className="absolute left-3 top-3 size-4 text-muted-foreground"/>
        <input className="field pl-10" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Try “scholarship”, “part 2”, “sports”…" aria-label="Search My Campulse"/>
      </div>
      <Button type="submit">Search</Button>
    </form>
    {term.length<2?<p className="mt-8 text-sm text-muted-foreground">Type at least two letters to search.</p>:
     isFetching?<p className="mt-8 text-sm text-muted-foreground">Searching…</p>:
     results.length?<div className="mt-8">
      <p className="text-xs text-muted-foreground">{results.length} result{results.length===1?'':'s'} for “{term}”</p>
      {results.map(p=><Link key={p.id} to="/stories/$id" params={{id:p.id}} className="news-item block border-b border-border py-5">
        <p className="text-[10px] font-bold uppercase text-primary">{p.sponsored?'SPONSORED · ':''}{blogLabel(p.category,p.blog_section)}</p>
        <h2 className="mt-1 text-lg leading-snug">{p.title}</h2>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.body}</p>
        <p className="mt-2 text-[10px] text-muted-foreground">{p.author_name} · {dateLabel(p.created_at)} · {p.faculty||'Campus-wide'}</p>
      </Link>)}
     </div>:
     <div className="py-12 text-center"><BookOpen className="mx-auto size-7 text-muted-foreground"/><h2 className="mt-3 text-lg">Nothing found for “{term}”.</h2><p className="mt-2 text-sm text-muted-foreground">Try different words, or check the campus feed.</p><Button asChild variant="outline" className="mt-4"><Link to="/">Back to the feed <ArrowUpRight/></Link></Button></div>}
  </div></Shell>;
}
