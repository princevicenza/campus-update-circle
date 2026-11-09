import { useEffect } from 'react';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useStudent } from '@/components/campus/AuthProvider';
import { profileComplete, SETUP_EXEMPT } from '@/lib/campus/profile-setup';

export const setupQueryKey = (id?: string) => ['profile-setup', id];

/** Sends signed-in users with an unfinished profile to the welcome screen. */
export function SetupGuard() {
  const { user } = useStudent();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data, isSuccess } = useQuery({
    queryKey: setupQueryKey(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('display_name,faculty,department,level,account_type').eq('id', user!.id).maybeSingle();
      return data;
    },
  });
  useEffect(() => {
    if (!user || !isSuccess || !data) return;
    if (SETUP_EXEMPT.includes(pathname)) return;
    if (!profileComplete(data)) void navigate({ to: '/welcome', replace: true });
  }, [user, isSuccess, data, pathname, navigate]);
  return null;
}
