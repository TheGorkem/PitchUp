import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMatch } from '@/api/matches';
import { supabase } from '@/lib/supabase';

let seq = 0;

/** Maç + katılımcılar; tablolardaki değişiklikler Realtime ile yeniden yüklenir. */
export function useMatch(matchId: string) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['match', matchId], queryFn: () => fetchMatch(matchId) });
  useEffect(() => {
    const refresh = () => qc.invalidateQueries({ queryKey: ['match', matchId] });
    const ch = supabase
      // Her ekran kendi kanalını açar: aynı adlı kanal paylaşılınca ikinci ekran
      // (ör. maç detayı açıkken skor ekranı) "after subscribe()" hatasıyla çöküyordu.
      .channel(`match:${matchId}:${++seq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches', filter: `id=eq.${matchId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_participants', filter: `match_id=eq.${matchId}` }, refresh)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [matchId, qc]);
  return q;
}
