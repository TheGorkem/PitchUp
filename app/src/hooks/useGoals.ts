import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchGoals } from '@/api/live';
import { supabase } from '@/lib/supabase';

export function useGoals(matchId: string) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['goals', matchId], queryFn: () => fetchGoals(matchId) });
  useEffect(() => {
    const ch = supabase
      .channel(`goals:${matchId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goal_events', filter: `match_id=eq.${matchId}` }, () =>
        qc.invalidateQueries({ queryKey: ['goals', matchId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [matchId, qc]);
  return q;
}
