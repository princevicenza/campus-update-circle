import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Renders a profile photo. avatar_url may be a full https link (older
// profiles) or a path inside the private `avatars` storage bucket, which
// needs a short-lived signed URL to display.
export function AvatarImage({ path, className, alt = '' }: { path: string; className?: string; alt?: string }) {
  const isLink = path.startsWith('http');
  const [url, setUrl] = useState(isLink ? path : '');
  useEffect(() => {
    if (isLink) { setUrl(path); return; }
    let alive = true;
    supabase.storage.from('avatars').createSignedUrl(path, 3600).then(({ data }) => {
      if (alive && data?.signedUrl) setUrl(data.signedUrl);
    });
    return () => { alive = false; };
  }, [path, isLink]);
  if (!url) return null;
  return <img src={url} alt={alt} className={className} />;
}
