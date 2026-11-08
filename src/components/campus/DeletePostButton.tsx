import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

/** Lets an author permanently delete their own post after confirming. */
export function DeletePostButton({ postId, label = 'Delete', onDeleted }: { postId: string; label?: string; onDeleted?: () => void }) {
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={busy}
      className="text-destructive"
      onClick={async () => {
        if (!window.confirm('Are you sure you want to permanently delete this submission?')) return;
        setBusy(true);
        const { error } = await supabase.rpc('delete_my_post', { post: postId });
        setBusy(false);
        if (error) return void toast.error(error.message);
        toast.success('Post deleted.');
        void qc.invalidateQueries();
        onDeleted?.();
      }}
    >
      <Trash2 /> {label}
    </Button>
  );
}
