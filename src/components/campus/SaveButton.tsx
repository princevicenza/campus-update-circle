import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from './AuthProvider';

export function SaveButton({ itemId, title, category, eventDate }: { itemId: string; title: string; category: string; eventDate?: string | null }) {
  const { user } = useStudent();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data: saved } = useQuery({
    queryKey: ['saved', user?.id, itemId],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('saved_items').select('id').eq('item_id', itemId).maybeSingle();
      return data;
    },
  });
  if (!user) return <Button asChild variant="outline" size="sm"><Link to="/auth"><Bookmark /> Sign in to save</Link></Button>;
  const toggle = async () => {
    setBusy(true);
    const { error } = saved
      ? await supabase.from('saved_items').delete().eq('id', saved.id)
      : await supabase.from('saved_items').insert({ item_id: itemId, title, category, remind_at: eventDate && new Date(eventDate) > new Date() ? eventDate : null });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(saved ? 'Removed from your portal.' : 'Saved to your portal.');
    void qc.invalidateQueries({ queryKey: ['saved'] });
    void qc.invalidateQueries({ queryKey: ['portal'] });
  };
  return <Button variant="outline" size="sm" disabled={busy} onClick={toggle}>{saved ? <><BookmarkCheck /> Saved</> : <><Bookmark /> Save</>}</Button>;
}
