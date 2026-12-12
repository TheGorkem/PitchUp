import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import NetInfo from '@react-native-community/netinfo';
import * as Crypto from 'expo-crypto';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { endMatch, PermanentError, sendDelete, sendGoal, startMatch, transferScorekeeper } from '@/api/live';
import { useMatch } from '@/hooks/useMatch';
import { useGoals } from '@/hooks/useGoals';
import { useDisputes } from '@/hooks/useMatchGoals';
import { useSession } from '@/hooks/useSession';
import { asyncStorageStore, createOutbox, type PendingGoal } from '@/live/outbox';
import { LiveScorer, type NewGoal } from '@/components/LiveScorer';
import type { ScoreGoal } from '@/domain/score';

const elapsedMinute = (startedAt: string | null) =>
  startedAt ? Math.max(0, Math.floor((Date.now() - Date.parse(startedAt)) / 60_000)) : 0;

export default function LiveScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { session } = useSession();
  const match = useMatch(matchId);
  const goals = useGoals(matchId);
  const [pending, setPending] = useState<PendingGoal[]>([]);
  const [pendingDeletes, setPendingDeletes] = useState<string[]>([]);
  const [minute, setMinute] = useState(0);
  const [showTransfer, setShowTransfer] = useState(false);
  const disputes = useDisputes(matchId, (goals.data ?? []).map((g) => g.id));

  const outbox = useMemo(
    () =>
      createOutbox(
        asyncStorageStore,
        async (g) => {
          try {
            await sendGoal(g);
          } catch (e) {
            if (e instanceof PermanentError) Alert.alert(e.message); // kalıcı hata: kuyruktan düşür
            else throw e;
          }
        },
        async (id) => {
          try {
            await sendDelete(id);
          } catch (e) {
            if (!(e instanceof PermanentError)) throw e;
          }
        },
      ),
    [],
  );

  const sync = useCallback(async () => {
    await outbox.flush();
    setPending((await outbox.pending()).filter((g) => g.matchId === matchId));
    setPendingDeletes(await outbox.pendingDeletes());
    goals.refetch();
  }, [outbox, matchId, goals]);

  useEffect(() => {
    sync();
    return NetInfo.addEventListener((s) => {
      if (s.isConnected) sync();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startedAt = match.data?.match.started_at ?? null;
  useEffect(() => {
    setMinute(elapsedMinute(startedAt));
    const t = setInterval(() => setMinute(elapsedMinute(startedAt)), 15_000);
    return () => clearInterval(t);
  }, [startedAt]);

  if (!match.data) return <Stack.Screen options={{ title: tr.live.title }} />;
  const m = match.data.match;
  const participants = match.data.participants;
  const iKeepScore = m.scorekeeper_id === session?.user.id;
  const canManage = match.data.canManage;
  const players = participants
    .filter((p) => p.attendance === 'going' && p.role !== 'spectator')
    .map((p) => ({ id: p.id, name: participantName(p), team: p.team }));

  const serverGoals = (goals.data ?? []).map((g) => ({
    id: g.id,
    team: g.team,
    scorerId: g.scorer_id,
    deleted: !!g.deleted_at || pendingDeletes.includes(g.id),
  }));
  const allGoals: ScoreGoal[] = [
    ...serverGoals,
    ...pending.filter((p) => !serverGoals.some((g) => g.id === p.id)).map((p) => ({ id: p.id, team: p.team, scorerId: p.scorerId })),
  ];

  const onGoal = async (g: NewGoal) => {
    await outbox.enqueue({ ...g, id: Crypto.randomUUID(), matchId });
    sync();
  };
  const onUndo = async () => {
    const last = [...allGoals].reverse().find((g) => !g.deleted);
    if (!last) return;
    await outbox.remove(last.id, matchId);
    sync();
  };
  const act = (fn: () => Promise<void>) => async () => {
    try {
      await fn();
      match.refetch();
    } catch (e) {
      Alert.alert((e as Error).message);
    }
  };

  return (
    <ScrollView>
      <Stack.Screen options={{ title: tr.live.title }} />
      {m.status === 'planned' && (iKeepScore || canManage) ? (
        <Pressable style={styles.primary} onPress={act(() => startMatch(matchId))}>
          <Text style={styles.primaryText}>{tr.live.start}</Text>
        </Pressable>
      ) : null}
      <LiveScorer
        players={players}
        goals={allGoals}
        pendingCount={pending.length + pendingDeletes.length}
        minute={minute}
        editable={iKeepScore && (m.status === 'live' || (m.status === 'ended' && (disputes.data ?? []).some((d) => d.status === 'open')))}
        onGoal={onGoal}
        onUndo={onUndo}
      />
      {m.status === 'live' && (iKeepScore || canManage) ? (
        <View style={styles.actions}>
          <Pressable style={styles.secondary} onPress={() => setShowTransfer(!showTransfer)}>
            <Text>{tr.live.transfer}</Text>
          </Pressable>
          {showTransfer ? (
            <View style={styles.list}>
              <Text style={styles.bold}>{tr.live.transferTo}</Text>
              {participants
                .filter((p) => p.user_id && p.role === 'player' && p.attendance === 'going')
                .map((p) => (
                  <Pressable key={p.id} onPress={act(async () => { await transferScorekeeper(matchId, p.user_id!); setShowTransfer(false); })}>
                    <Text style={styles.link}>{participantName(p)}</Text>
                  </Pressable>
                ))}
            </View>
          ) : null}
          <Pressable
            style={styles.danger}
            onPress={() =>
              Alert.alert(tr.live.end, tr.live.endConfirm, [
                { text: tr.common.cancel, style: 'cancel' },
                { text: tr.live.end, style: 'destructive', onPress: act(async () => { await outbox.flush(); await endMatch(matchId); }) },
              ])
            }>
            <Text style={styles.primaryText}>{tr.live.end}</Text>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  actions: { padding: 16, gap: 12 },
  primary: { margin: 16, backgroundColor: '#1e8449', borderRadius: 8, padding: 14, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '700' },
  secondary: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 14, alignItems: 'center' },
  danger: { backgroundColor: '#c0392b', borderRadius: 8, padding: 14, alignItems: 'center' },
  list: { gap: 8 },
  bold: { fontWeight: '600' },
  link: { color: '#1e8449', paddingVertical: 4 },
});
