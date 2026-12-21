import { StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { formatRating, formatScore, MIN_RATED_MATCHES } from '@/api/stats';

export type Stats = {
  rating: number | null;
  rated_matches: number;
  matches: number;
  goals: number;
  assists: number;
  key_passes: number;
  mvps: number;
  last5: number[];
};

export function StatsCard({ stats, title }: { stats: Stats; title?: string }) {
  return (
    <View style={styles.card}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <View style={styles.row}>
        <Text style={styles.big}>{formatRating(stats.rating === null ? null : Number(stats.rating), stats.rated_matches)}</Text>
        <Text style={styles.muted}>
          {tr.stats.rating} · {stats.matches} {tr.stats.matches.toLowerCase()}
        </Text>
      </View>
      <View style={styles.grid}>
        <Text>{`${tr.stats.goals}: ${stats.goals}`}</Text>
        <Text>{`${tr.stats.assists}: ${stats.assists}`}</Text>
        <Text>{`${tr.stats.keyPasses}: ${stats.key_passes}`}</Text>
        <Text>{`${tr.stats.mvps}: ${stats.mvps}`}</Text>
      </View>
      {stats.last5.length ? (
        <Text style={styles.muted}>
          {tr.stats.last5}: <Text>{stats.last5.map((x) => formatScore(Number(x))).join(' · ')}</Text>
        </Text>
      ) : null}
    </View>
  );
}

export type LeaderRow = { userId: string; name: string; rating: number | null; ratedMatches: number };

export const isRanked = (r: LeaderRow) => r.rating !== null && r.ratedMatches >= MIN_RATED_MATCHES;

/** Puana göre azalan; 3 maçtan az puanlananlar ("Yeni") sonda. */
export function rankLeaderboard(rows: LeaderRow[]): LeaderRow[] {
  return [...rows].sort((a, b) => {
    if (isRanked(a) !== isRanked(b)) return isRanked(a) ? -1 : 1;
    return (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name, 'tr');
  });
}

export function Leaderboard({ rows }: { rows: LeaderRow[] }) {
  const ranked = isRanked;
  const sorted = rankLeaderboard(rows);
  return (
    <View>
      {sorted.map((r, i) => (
        <View key={r.userId} style={styles.lbRow}>
          <Text style={styles.rank}>{ranked(r) ? i + 1 : '–'}</Text>
          <Text testID="lb-name" style={styles.name}>
            {r.name}
          </Text>
          <Text style={styles.bold}>{formatRating(r.rating, r.ratedMatches)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  big: { fontSize: 32, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  muted: { color: '#555' },
  lbRow: { flexDirection: 'row', paddingVertical: 8, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ccc' },
  rank: { width: 24, color: '#555' },
  name: { flex: 1 },
  bold: { fontWeight: '700' },
});
