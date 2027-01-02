import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchArcadeBoard } from '@/api/arcade';
import { useOnline } from '@/components/OfflineBanner';
import { myLocalBest, rankBoard, weekKey, type GameId } from '@/domain/arcade';
import { tr } from '@/i18n/tr';
import { syncScores, useScores } from '@/lib/arcadeStore';

/** Oyun skorlarını bağlantı geldikçe gönderir: girişte, yeni skorda, bağlantı dönünce ve uygulama öne gelince. */
export function useArcadeSync(session: Session | null) {
  const qc = useQueryClient();
  const online = useOnline();
  const scores = useScores();
  const uid = session?.user.id;
  const token = session?.access_token;
  useEffect(() => {
    if (!uid || !online) return;
    const go = () =>
      void syncScores(uid).then((sent) => {
        if (sent) void qc.invalidateQueries({ queryKey: ['arcade'] });
      });
    go();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') go();
    });
    return () => sub.remove();
  }, [uid, token, online, scores, qc]);
}

export function useArcadeBoard(uid: string | undefined, game: GameId, groupId: string | null, weekly: boolean) {
  const scores = useScores();
  // Hafta anahtara girer: çevrimdışıyken geçen haftanın listesi bu hafta diye görünmesin.
  const period = weekly ? weekKey(new Date()) : 'all';
  const q = useQuery({
    queryKey: ['arcade', game, groupId, period],
    queryFn: () => fetchArcadeBoard(game, groupId, weekly),
    enabled: !!uid,
  });
  const rows = uid ? rankBoard(q.data ?? [], { userId: uid, name: tr.arcade.you, best: myLocalBest(scores, uid, game, weekly) }) : [];
  return { ...q, rows };
}
