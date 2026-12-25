import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchScoreDetails } from '@/api/score';
import { useMatch } from '@/hooks/useMatch';
import { MatchResults } from '@/components/MatchResults';
import { Awards } from '@/components/Awards';
import { fetchAwards } from '@/api/predictions';
import { fetchExcuses, saveExcuse } from '@/api/excuses';
import { Excuses } from '@/components/Excuses';
import { useSession } from '@/hooks/useSession';
import { TEAM_COLORS } from '@/components/TeamBuilder';
import { PrimaryButton } from '@/components/Night';
import { makeStyles, radius, useTheme } from '@/theme';

export default function SummaryScreen() {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const match = useMatch(matchId);
  const details = useQuery({ queryKey: ['score', matchId], queryFn: () => fetchScoreDetails(matchId) });
  const awards = useQuery({ queryKey: ['awards', matchId], queryFn: () => fetchAwards(matchId) });
  const { session } = useSession();
  const excuses = useQuery({ queryKey: ['excuses', matchId], queryFn: () => fetchExcuses(matchId) });
  const excuse = useMutation({
    mutationFn: (body: string) => saveExcuse(matchId, body),
    onError: (e: Error) => Alert.alert(e.message),
    onSuccess: () => excuses.refetch(),
  });
  if (!match.data || !details.data) return <Stack.Screen options={{ title: tr.match.summary }} />;
  const { match: m, participants } = match.data;
  const lines = details.data.lines
    .map((l) => ({ ...l, p: participants.find((p) => p.id === l.participant_id) }))
    .filter((l) => l.p)
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists);
  const nameOf = (id: string | null) => {
    if (id === null) return tr.awards.post;
    const p = participants.find((x) => x.id === id);
    return p ? participantName(p) : '?';
  };
  const me = participants.find((p) => p.user_id === session?.user.id && p.role === 'player' && p.attendance === 'going');
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr.match.summary }} />
      <View style={styles.scoreCard}>
        <View style={styles.side}>
          <Text style={[styles.teamName, { color: TEAM_COLORS.A }]}>{tr.teams.teamName.A}</Text>
        </View>
        <Text style={styles.score}>{`${m.score_a ?? 0} – ${m.score_b ?? 0}`}</Text>
        <View style={styles.side}>
          <Text style={[styles.teamName, { color: TEAM_COLORS.B }]}>{tr.teams.teamName.B}</Text>
        </View>
      </View>
      {lines.length ? (
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.name, styles.th]}>{tr.summary.player}</Text>
            <Text style={[styles.num, styles.th]}>{tr.score.goals}</Text>
            <Text style={[styles.num, styles.th]}>{tr.summary.assistShort}</Text>
            <Text style={[styles.num, styles.th]}>{tr.summary.keyPassShort}</Text>
          </View>
          {lines.map((l) => (
            <View key={l.participant_id} style={styles.tr}>
              <Text style={[styles.name, { color: l.p!.team ? TEAM_COLORS[l.p!.team] : night.text }]}>{participantName(l.p!)}</Text>
              <Text style={styles.num}>{l.goals}</Text>
              <Text style={styles.num}>{l.assists}</Text>
              <Text style={styles.num}>{l.key_passes}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <Awards
        awards={awards.data ?? []}
        nameOf={nameOf}
      />
      {m.status === 'finalized' ? (
        <PrimaryButton label={tr.share.expose} onPress={() => router.push(`/match/${matchId}/share?kind=expose`)} />
      ) : null}
      {m.score_state === 'confirmed' ? (
        <PrimaryButton label={tr.share.result} onPress={() => router.push(`/match/${matchId}/share?kind=result`)} />
      ) : null}
      {excuses.data ? (
        <Excuses
          excuses={excuses.data.map((e) => ({ id: e.participant_id, name: nameOf(e.participant_id), body: e.body }))}
          mine={me ? (excuses.data.find((e) => e.participant_id === me.id)?.body ?? '') : null}
          busy={excuse.isPending}
          onSave={(b) => excuse.mutate(b)}
        />
      ) : null}
      <MatchResults match={m} participants={participants} />
    </ScrollView>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { padding: 20, gap: 16 },
  scoreCard: { ...glass, borderRadius: radius.card, padding: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  side: { flex: 1, alignItems: 'center' },
  teamName: { fontSize: 15, fontWeight: '700' },
  score: { fontSize: 44, fontWeight: '800', color: night.text },
  table: { ...glass, borderRadius: radius.card, overflow: 'hidden' },
  tr: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, borderColor: night.fill },
  th: { fontWeight: '700', color: night.textMuted, fontSize: 12 },
  name: { flex: 1, fontSize: 15, fontWeight: '600' },
  num: { width: 40, textAlign: 'center', color: night.text, fontSize: 15 },
}));
