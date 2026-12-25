import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TEAM_COLORS } from '@/components/TeamBuilder';
import { headlineFor, type Scorer } from '@/domain/headline';
import type { TeamSide } from '@/domain/types';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

type Props = {
  matchId: string;
  venue: string;
  when: string;
  scoreA: number;
  scoreB: number;
  scorers: Scorer[];
  mvp: { name: string; team: TeamSide } | null;
};

/** Maç sonu gazete manşeti: hikâye oranında (9:16) paylaşılacak kart. */
export const ResultShareCard = forwardRef<ComponentRef<typeof View>, Props>(function ResultShareCard(
  { matchId, venue, when, scoreA, scoreB, scorers, mvp },
  ref,
) {
  const styles = useStyles();
  const { title } = headlineFor({ scoreA, scoreB, scorers, mvp, seed: matchId });
  const list = (s: TeamSide) =>
    scorers
      .filter((x) => x.team === s && (x.goals > 0 || x.assists > 0))
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists)
      .map((x) => (
        <Text key={x.name} style={styles.line} numberOfLines={1}>
          {x.name}
          <Text style={styles.lineStat}>{` ${tr.share.stat(x.goals, x.assists)}`}</Text>
        </Text>
      ));
  return (
    <View ref={ref} collapsable={false} style={styles.card} testID="result-card">
      <View style={styles.block}>
        <Text style={styles.paper}>{tr.share.paper}</Text>
        <Text style={styles.edition}>{`${when} · ${venue}`}</Text>
        <View style={styles.rule} />
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.block}>
        <View style={styles.scoreRow}>
          <View style={styles.side}>
            <Text style={[styles.teamName, { color: TEAM_COLORS.A }]}>{tr.teams.teamName.A}</Text>
          </View>
          <Text style={styles.score}>{`${scoreA}–${scoreB}`}</Text>
          <View style={styles.side}>
            <Text style={[styles.teamName, { color: TEAM_COLORS.B }]}>{tr.teams.teamName.B}</Text>
          </View>
        </View>
        {mvp ? (
          <View style={styles.mvp}>
            <Text style={styles.mvpLabel}>{tr.share.mvp}</Text>
            <Text style={styles.mvpName}>{mvp.name}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.columns}>
        <View style={[styles.col, { borderColor: TEAM_COLORS.A }]}>{list('A')}</View>
        <View style={[styles.col, { borderColor: TEAM_COLORS.B }]}>{list('B')}</View>
      </View>
      <Text style={styles.brand}>{tr.share.brand}</Text>
    </View>
  );
});

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  card: { width: 360, aspectRatio: 9 / 16, backgroundColor: night.bg, padding: 22, justifyContent: 'space-between' },
  block: { gap: 8 },
  paper: { color: night.text, fontSize: 20, fontWeight: '900', letterSpacing: 1 },
  edition: { color: night.textMuted, fontSize: 12 },
  rule: { height: 3, backgroundColor: night.green, borderRadius: 2, marginBottom: 6 },
  title: { color: night.text, fontSize: 32, lineHeight: 36, fontWeight: '900' },
  scoreRow: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, alignItems: 'center' },
  teamName: { fontSize: 16, fontWeight: '800' },
  score: { color: night.text, fontSize: 56, fontWeight: '900', fontVariant: ['tabular-nums'] },
  mvp: { backgroundColor: night.goldTint, borderRadius: 18, padding: 12, alignItems: 'center' },
  mvpLabel: { color: night.gold, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  mvpName: { color: night.text, fontSize: 22, fontWeight: '800' },
  columns: { flexDirection: 'row', gap: 12, minHeight: 90 },
  col: { flex: 1, gap: 4, borderLeftWidth: 2, paddingLeft: 10 },
  line: { color: night.text, fontSize: 14, fontWeight: '600' },
  lineStat: { color: night.textMuted, fontWeight: '400' },
  brand: { color: night.textFaint, fontSize: 12, textAlign: 'center' },
}));
