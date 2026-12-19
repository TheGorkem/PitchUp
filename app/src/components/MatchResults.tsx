import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { fetchMatchScores, formatScore } from '@/api/stats';
import { participantName, type Match, type Participant } from '@/api/matches';
import { formatDateTime } from '@/lib/format';

export type ResultRow = { id: string; name: string; score: number; isMvp: boolean };
const DAY = 24 * 3600_000;

export function ResultsView({
  status,
  endedAt,
  rows,
  mvpName,
}: {
  status: string;
  endedAt: string | null;
  rows: ResultRow[];
  mvpName?: string;
}) {
  if (status !== 'finalized') {
    if (!endedAt) return null;
    return <Text style={styles.muted}>{tr.results.revealAt(formatDateTime(new Date(Date.parse(endedAt) + DAY).toISOString()))}</Text>;
  }
  if (!rows.length) return <Text style={styles.muted}>{tr.results.notEnough}</Text>;
  return (
    <View style={styles.list}>
      {mvpName ? <Text style={styles.mvpHeadline}>{tr.results.mvpOfMatch(mvpName)}</Text> : null}
      <Text style={styles.h}>{tr.results.title}</Text>
      {[...rows]
        .sort((a, b) => b.score - a.score)
        .map((r) => (
          <View key={r.id} style={styles.row}>
            <Text testID="result-name" style={styles.name}>
              {r.name}
            </Text>
            {r.isMvp ? <Text style={styles.mvp}>{tr.results.mvp}</Text> : null}
            <Text style={styles.score}>{formatScore(r.score)}</Text>
          </View>
        ))}
    </View>
  );
}

export function MatchResults({ match, participants }: { match: Match; participants: Participant[] }) {
  const scores = useQuery({
    queryKey: ['scores', match.id],
    queryFn: () => fetchMatchScores(match.id),
    enabled: match.status === 'finalized',
  });
  const name = (id: string) => {
    const p = participants.find((x) => x.id === id);
    return p ? participantName(p) : '?';
  };
  const mvp = (scores.data ?? []).find((s) => s.is_mvp);
  const rows: ResultRow[] = (scores.data ?? [])
    .filter((s) => s.score !== null)
    .map((s) => {
      return { id: s.participant_id, name: name(s.participant_id), score: Number(s.score), isMvp: s.is_mvp };
    });
  return <ResultsView status={match.status} endedAt={match.score_confirmed_at} rows={rows} mvpName={mvp ? name(mvp.participant_id) : undefined} />;
}

const styles = StyleSheet.create({
  list: { gap: 6 },
  h: { fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  name: { flex: 1 },
  mvp: { backgroundColor: '#f1c40f', borderRadius: 8, paddingHorizontal: 6, fontWeight: '700', overflow: 'hidden' },
  score: { fontWeight: '700', minWidth: 36, textAlign: 'right' },
  muted: { color: '#555' },
  mvpHeadline: { fontSize: 18, fontWeight: '700', backgroundColor: '#fef5d4', borderRadius: 8, padding: 10, overflow: 'hidden' },
});
