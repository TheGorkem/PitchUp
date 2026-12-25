import { useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchDuelResults, fetchSquads, saveSquad, voteDuel } from '@/api/games';
import { fetchSeason } from '@/api/season';
import { duelPair, duelRanking, monthKey, squadLocked, squadTable } from '@/domain/games';

/** Ayın ilk gününde kurulan kadrolar tüm ayı sayar; sonradan kurulanlar kuruluşlarından itibaren. */
const monthSince = (since: Record<string, string>, start: Date) =>
  Object.fromEntries(Object.entries(since).filter(([, t]) => new Date(t).getTime() > start.getTime()));
import { rangeStart } from '@/domain/season';
import { DuelCard, DuelRankingList, SquadPicker, SquadTableView } from '@/components/Games';
import { PillSwitch } from '@/components/Night';
import { useBlocks } from '@/hooks/useBlocks';
import { useGroup } from '@/hooks/useGroups';
import { useSession } from '@/hooks/useSession';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

type Tab = 'duel' | 'squad';

export default function GamesScreen() {
  const styles = useStyles();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const qc = useQueryClient();
  const group = useGroup(groupId);
  const { isBlocked } = useBlocks();
  const [tab, setTab] = useState<Tab>('duel');
  const [seed, setSeed] = useState(0);

  const members = group.data?.members ?? [];
  const players = members.map((m) => ({
    id: m.user_id,
    name: m.profiles?.nickname || m.profiles?.display_name || '?',
    photoUrl: isBlocked(m.user_id) ? null : m.profiles?.avatar_url,
  }));
  const names = Object.fromEntries(players.map((p) => [p.id, p.name]));
  const byId = (id: string) => players.find((p) => p.id === id)!;

  // Kim daha iyi?
  const results = useQuery({ queryKey: ['duels', groupId], queryFn: () => fetchDuelResults(groupId) });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pair = useMemo(() => duelPair(players.map((p) => p.id), me), [players.length, me, seed]);
  const vote = useMutation({
    mutationFn: ({ w, l }: { w: string; l: string }) => voteDuel(groupId, w, l),
    onSuccess: () => {
      setSeed((s) => s + 1);
      qc.invalidateQueries({ queryKey: ['duels', groupId] });
    },
    onError: (e: Error) => Alert.alert(e.message),
  });

  // Kadro ligi
  const start = rangeStart('month')!;
  const month = monthKey(start);
  const squads = useQuery({ queryKey: ['squads', groupId, month], queryFn: () => fetchSquads(groupId, month) });
  const season = useQuery({ queryKey: ['season', groupId, 'month'], queryFn: () => fetchSeason(groupId, start) });
  const starts = [...(group.data?.matches ?? []), ...(group.data?.pastMatches ?? [])].map((m) => m.starts_at);
  const locked = squadLocked(starts, start);
  const save = useMutation({
    mutationFn: (ids: string[]) => saveSquad(groupId, ids),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['squads', groupId, month] });
      Alert.alert(tr.games.saved);
    },
    onError: (e: Error) => Alert.alert(e.message),
  });

  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr.games.title }} />
      <PillSwitch<Tab> height={40} strong={false} value={tab} onChange={setTab}
        options={(['duel', 'squad'] as Tab[]).map((t) => ({ value: t, label: tr.games.tabs[t] }))} />
      {tab === 'duel' ? (
        <>
          <Text style={styles.hint}>{tr.games.duelHint}</Text>
          {group.isSuccess && !pair ? <Text style={styles.hint}>{tr.games.notEnough}</Text> : null}
          {pair ? (
            <DuelCard a={byId(pair[0])} b={byId(pair[1])} onSkip={() => setSeed((s) => s + 1)} onVote={(w, l) => vote.mutate({ w, l })} />
          ) : null}
          <Text style={styles.section}>{tr.games.ranking}</Text>
          <DuelRankingList rows={duelRanking(results.data ?? [])} names={names} />
        </>
      ) : (
        <>
          <Text style={styles.hint}>{tr.games.squadHint}</Text>
          {squads.isSuccess && group.isSuccess ? (
            <SquadPicker key={month} players={players} initial={squads.data.squads[me] ?? []} locked={locked} busy={save.isPending} onSave={(ids) => save.mutate(ids)} />
          ) : null}
          <Text style={styles.section}>{tr.games.table}</Text>
          <SquadTableView rows={squadTable(season.data ?? [], squads.data?.squads ?? {}, monthSince(squads.data?.since ?? {}, start))} names={names} />
          <View style={styles.rules}>
            <Text style={styles.hint}>{tr.games.rules}</Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((night) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  hint: { color: night.textMuted, fontSize: 14, lineHeight: 20 },
  section: { color: night.text, fontSize: 18, fontWeight: '800', marginTop: 8 },
  rules: { paddingTop: 4 },
}));
