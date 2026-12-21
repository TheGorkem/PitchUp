import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchScoreDetails } from '@/api/score';
import { useMatch } from '@/hooks/useMatch';
import { MatchResults } from '@/components/MatchResults';
import { TEAM_COLORS } from '@/components/TeamBuilder';

export default function SummaryScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const match = useMatch(matchId);
  const details = useQuery({ queryKey: ['score', matchId], queryFn: () => fetchScoreDetails(matchId) });
  if (!match.data || !details.data) return <Stack.Screen options={{ title: tr.match.summary }} />;
  const { match: m, participants } = match.data;
  const lines = details.data.lines
    .map((l) => ({ ...l, p: participants.find((p) => p.id === l.participant_id) }))
    .filter((l) => l.p)
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr.match.summary }} />
      <Text style={styles.score}>
        {tr.teams.teamName.A} {m.score_a ?? 0} – {m.score_b ?? 0} {tr.teams.teamName.B}
      </Text>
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
              <Text style={[styles.name, { color: l.p!.team ? TEAM_COLORS[l.p!.team] : undefined }]}>{participantName(l.p!)}</Text>
              <Text style={styles.num}>{l.goals}</Text>
              <Text style={styles.num}>{l.assists}</Text>
              <Text style={styles.num}>{l.key_passes}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <MatchResults match={m} participants={participants} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  score: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  table: { borderWidth: 1, borderColor: '#DDE4DF', borderRadius: 12, overflow: 'hidden' },
  tr: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ddd' },
  th: { fontWeight: '700', color: '#5B6B62', fontSize: 12 },
  name: { flex: 1 },
  num: { width: 40, textAlign: 'center' },
});
