import { useQuery } from '@tanstack/react-query';
import { BadgeCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { roleLabel, topRole } from '@/lib/campus/data';

/** Looks up verified student-authority roles for a set of authors (public, read-only). */
export function useVerifiedRoles(userIds: (string | null | undefined)[]) {
  const ids = [...new Set(userIds.filter((id): id is string => !!id))].sort();
  return useQuery({
    queryKey: ['verified-roles', ids],
    enabled: ids.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('verified_roles', { user_ids: ids });
      if (error) throw error;
      const map: Record<string, { role: string; area: string }[]> = {};
      for (const r of data ?? []) (map[r.user_id] ||= []).push({ role: r.role, area: r.area });
      return map;
    },
  }).data ?? {};
}

export function VerifiedBadge({ roles }: { roles?: { role: string; area: string }[] | undefined }) {
  const top = topRole(roles ?? []);
  if (!top) return null;
  const title = `Verified ${roleLabel(top.role)}${top.area ? ` · ${top.area}` : ''}`;
  return (
    <span title={title} className="ml-1.5 inline-flex items-center gap-1 rounded-sm bg-primary/10 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-primary">
      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
      {roleLabel(top.role)}
      <span className="sr-only"> — verified student authority</span>
    </span>
  );
}
