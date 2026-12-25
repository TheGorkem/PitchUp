import { StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { formatRating, formatScore, MIN_RATED_MATCHES } from '@/api/stats';
import { makeStyles, radius, useTheme } from '@/theme';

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
  const { night, glass, primaryGlow, nightText } = useTheme();
  const styles = useStyles();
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
        <Text style={nightText}>{`${tr.stats.goals}: ${stats.goals}`}</Text>
        <Text style={nightText}>{`${tr.stats.assists}: ${stats.assists}`}</Text>
        <Text style={nightText}>{`${tr.stats.keyPasses}: ${stats.key_passes}`}</Text>
        <Text style={nightText}>{`${tr.stats.mvps}: ${stats.mvps}`}</Text>
      </View>
      {stats.last5.length ? (
        <Text style={styles.muted}>
          {tr.stats.last5}: <Text style={nightText}>{stats.last5.map((x) => formatScore(Number(x))).join(' · ')}</Text>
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
  const { night, glass, primaryGlow, nightText } = useTheme();
  const styles = useStyles();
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

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  card: { gap: 10, ...glass, borderRadius: radius.card, padding: 18 },
  title: { fontSize: 16, fontWeight: '700', color: night.text },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  big: { fontSize: 36, fontWeight: '800', color: night.green },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  muted: { color: night.textMuted },
  lbRow: { flexDirection: 'row', paddingVertical: 10, gap: 8, borderBottomWidth: 1, borderColor: night.fill },
  rank: { width: 24, color: night.textMuted },
  name: { flex: 1, color: night.text },
  bold: { fontWeight: '700', color: night.text },
}));
