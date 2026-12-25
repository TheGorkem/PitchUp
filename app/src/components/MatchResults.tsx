import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { fetchMatchScores, formatScore } from '@/api/stats';
import { participantName, type Match, type Participant } from '@/api/matches';
import { formatDateTime } from '@/lib/format';
import { makeStyles, radius, useTheme } from '@/theme';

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
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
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
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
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

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  list: { gap: 8, ...glass, borderRadius: radius.card, padding: 18 },
  h: { fontSize: 13, fontWeight: '600', color: night.textMuted, letterSpacing: 0.6, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  name: { flex: 1, color: night.text, fontSize: 16 },
  mvp: { backgroundColor: night.gold, color: night.bg, borderRadius: 8, paddingHorizontal: 6, fontWeight: '700', overflow: 'hidden' },
  score: { fontWeight: '700', minWidth: 36, textAlign: 'right', color: night.text, fontSize: 16 },
  muted: { color: night.textMuted },
  mvpHeadline: { fontSize: 20, fontWeight: '800', color: night.gold, backgroundColor: night.goldTint, borderRadius: radius.row, padding: 16, overflow: 'hidden', textAlign: 'center' },
}));
