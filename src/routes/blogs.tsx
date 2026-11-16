import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PenLine, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/button';
import { campusQuery, pageHead } from '@/lib/campus/queries';
import { dateLabel, blogSections } from '@/lib/campus/data';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from '@/components/campus/AuthProvider';
import { SignInPrompt } from '@/components/campus/Forms';
import { ViewCount } from '@/components/campus/Social';

export const Route = createFileRoute('/blogs')({
  head: () => pageHead('Student blogs', 'Read and write student blogs from the OAU community — published instantly on My Campulse.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(campusQuery),
  component: Blogs,
});

function Blogs() {
  const { data } = useSuspenseQuery(campusQuery);
  const [section, setSection] = useState('');
  const blogs = data.posts.filter((p) => p.category === 'Blog' && (!section || p.blog_section === section));
  const { user } = useStudent();
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function publish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { data: p } = await supabase.from('profiles').select('display_name,faculty').eq('id', user.id).maybeSingle();
    const { data: row, error } = await supabase.from('posts').insert({
      author_id: user.id, author_name: p?.display_name || 'Student', faculty: p?.faculty || '',
      title: String(f.get('title')).trim(), body: String(f.get('body')).trim(),
      category: 'Blog', blog_section: String(f.get('section')), status: 'published', source: 'Student blog',
    }).select('id').single();
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Your blog is live!');
    await qc.invalidateQueries({ queryKey: ['campus-public'] });
    void navigate({ to: '/stories/$id', params: { id: row.id } });
  }

  return (
    <Shell>
      <section className="campus-container max-w-3xl py-8">
        <p className="text-xs font-bold uppercase text-primary">Student blogs</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Your voice, published instantly.</h1>
        <p className="mt-3 text-sm text-muted-foreground">Anyone can write. No approval needed — just keep it respectful and follow the <Link to="/guidelines" className="underline">community guidelines</Link>.</p>
        <div className="mt-6">
          {!user ? <SignInPrompt text="write a blog" /> : !writing ? (
            <Button onClick={() => setWriting(true)}><PenLine />Write a blog</Button>
          ) : (
            <form onSubmit={publish} className="space-y-3 rounded-lg border border-border p-4">
              <select name="section" required defaultValue="" className="field" aria-label="Blog section"><option value="" disabled>Choose a section</option>{blogSections.map((s) => <option key={s}>{s}</option>)}</select>
              <input name="title" required minLength={3} maxLength={160} className="field" placeholder="Blog title" aria-label="Blog title" />
              <textarea name="body" required minLength={20} maxLength={20000} rows={10} className="field" placeholder="Write your blog…" aria-label="Blog content" />
              <div className="flex gap-2"><Button disabled={busy}><Send />{busy ? 'Publishing…' : 'Publish now'}</Button><Button type="button" variant="ghost" onClick={() => setWriting(false)}>Cancel</Button></div>
            </form>
          )}
        </div>
        <div className="mt-8 flex gap-1 overflow-x-auto">{['', ...blogSections].map((s) => <Button key={s || 'all'} size="sm" variant={s === section ? 'default' : 'ghost'} onClick={() => setSection(s)} className="shrink-0">{s || 'All sections'}</Button>)}</div>
        <div className="mt-3 divide-y divide-border border-t border-border">
          {blogs.length === 0 && <p className="py-8 text-sm text-muted-foreground">No blogs yet. Be the first to write one!</p>}
          {blogs.map((b) => (
            <Link key={b.id} to="/stories/$id" params={{ id: b.id }} className="block py-5 hover:text-primary">
              {b.blog_section && <p className="text-[10px] font-bold uppercase text-primary">{b.blog_section}</p>}
              <h2 className="mt-1 text-xl leading-snug">{b.title}</h2>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{b.body}</p>
              <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">{b.author_name} · {dateLabel(b.created_at)} · <ViewCount views={b.views} /></p>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  );
}
