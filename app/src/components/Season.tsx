import { StyleSheet, Text, View } from 'react-native';
import { Avatar, GlassCard } from '@/components/Night';
import { formatScore } from '@/api/stats';
import { badgeHolders, type BadgeKey, type Pair, type Result, type SeasonRow, type Trend, type WeekPlayer } from '@/domain/season';
import { tr } from '@/i18n/tr';
import type { Palette } from '@/domain/themes';
import { makeStyles, radius, useTheme } from '@/theme';

const resultColor = (night: Palette): Record<Result, string> => ({ W: night.green, D: night.textMuted, L: night.danger });
const trendStyle = (night: Palette): Record<Trend, { icon: string; color: string }> => ({
  up: { icon: '▲', color: night.green },
  down: { icon: '▼', color: night.danger },
  flat: { icon: '•', color: night.textFaint },
});
const BADGE_ICON: Record<BadgeKey, string> = { hatTrick: '⚽', topScorer: '👑', topAssist: '🎯', ironMan: '🛡️', mvpCollector: '⭐', winStreak: '🔥' };

export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function FormDots({ form }: { form: Result[] }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.dots}>
      {form.map((r, i) => (
        <View key={i} style={[styles.dot, { backgroundColor: resultColor(night)[r] }]}>
          <Text style={styles.dotText}>{tr.season.result[r]}</Text>
        </View>
      ))}
    </View>
  );
}

export function SeasonTable({ rows }: { rows: SeasonRow[] }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const c = tr.season.cols;
  return (
    <GlassCard style={styles.card}>
      <View style={[styles.tr, styles.head]}>
        <Text style={styles.rank}>#</Text>
        <Text style={[styles.name, styles.th]}>{tr.summary.player}</Text>
        {[c.played, c.won, c.drawn, c.lost, c.diff].map((h) => (
          <Text key={h} style={[styles.num, styles.th]}>{h}</Text>
        ))}
        <Text style={[styles.pts, styles.th]}>{c.points}</Text>
      </View>
      {rows.map((r, i) => (
        <View key={r.userId} style={[styles.tr, styles.divider]} testID="season-row">
          <Text style={styles.rank}>{i + 1}</Text>
          <View style={styles.nameCell}>
            <Text style={styles.nameText} numberOfLines={1}>
              {r.name} <Text accessibilityLabel={tr.season.trend[r.trend]} style={{ color: trendStyle(night)[r.trend].color }}>{trendStyle(night)[r.trend].icon}</Text>
            </Text>
            <FormDots form={r.form} />
          </View>
          {[r.played, r.won, r.drawn, r.lost].map((n, k) => (
            <Text key={k} style={styles.num}>{n}</Text>
          ))}
          <Text style={styles.num}>{r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}</Text>
          <Text style={styles.pts}>{r.points}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

export function LeaderList({ rows, metric }: { rows: SeasonRow[]; metric: 'goals' | 'assists' }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <GlassCard style={styles.card}>
      {rows.map((r, i) => (
        <View key={r.userId} style={[styles.leader, i > 0 && styles.divider]}>
          <Text style={[styles.leaderRank, i === 0 && { color: night.gold }]}>{i + 1}</Text>
          <Avatar name={r.name} id={r.userId} size={32} />
          <Text style={styles.leaderName} numberOfLines={1}>{r.name}</Text>
          <Text style={styles.leaderSub}>{tr.season.matches(r.played)}</Text>
          <Text style={styles.leaderValue}>{r[metric]}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

export function TeamOfWeek({ players }: { players: WeekPlayer[] }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <GlassCard style={styles.weekCard}>
      {players.map((p) => (
        <View key={p.userId} style={styles.weekPlayer} testID="week-player">
          <Avatar name={p.name} id={p.userId} size={44} />
          <Text style={styles.weekName} numberOfLines={1}>{p.name}</Text>
          <Text style={styles.weekScore}>{formatScore(p.score)}</Text>
          {p.gk ? <Text style={styles.weekGk}>{tr.season.keeper}</Text> : null}
        </View>
      ))}
    </GlassCard>
  );
}

export function BadgeList({ badges, names }: { badges: Record<string, BadgeKey[]>; names: Record<string, string> }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <GlassCard style={styles.card}>
      {badgeHolders(badges).map(({ badge, userIds }, i) => (
        <View key={badge} style={[styles.badgeRow, i > 0 && styles.divider]}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{`${BADGE_ICON[badge]} ${tr.season.badge[badge]}`}</Text>
          </View>
          <Text style={styles.badgeNames}>{userIds.map((id) => names[id] ?? '?').join(', ')}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

export function PairList({ pairs }: { pairs: Pair[] }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <GlassCard style={styles.card}>
      {pairs.map((p, i) => (
        <View key={`${p.a}|${p.b}`} style={[styles.leader, i > 0 && styles.divider]}>
          <View style={styles.pairAvatars}>
            <Avatar name={p.aName} id={p.a} size={30} />
            <View style={{ marginLeft: -8 }}>
              <Avatar name={p.bName} id={p.b} size={30} />
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.leaderName} numberOfLines={1}>{`${p.aName} & ${p.bName}`}</Text>
            <Text style={styles.leaderSub}>{tr.season.pairLine(p.played, p.won)}</Text>
          </View>
          <Text style={styles.leaderValue}>{`%${Math.round((p.won / p.played) * 100)}`}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  section: { gap: 2, marginTop: 6 },
  sectionTitle: { color: night.text, fontSize: 20, fontWeight: '800' },
  hint: { color: night.textMuted, fontSize: 13 },
  card: { paddingVertical: 6, paddingHorizontal: 14 },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 4 },
  head: { paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderColor: night.line },
  th: { color: night.textMuted, fontSize: 12, fontWeight: '700' },
  rank: { width: 20, color: night.textMuted, fontSize: 13 },
  name: { flex: 1 },
  nameCell: { flex: 1, gap: 4 },
  nameText: { color: night.text, fontSize: 15, fontWeight: '600' },
  num: { width: 26, textAlign: 'center', color: night.textSecondary, fontSize: 13, fontVariant: ['tabular-nums'] },
  pts: { width: 30, textAlign: 'center', color: night.green, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontSize: 9, fontWeight: '800', color: night.bg },
  leader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  leaderRank: { width: 18, color: night.textMuted, fontWeight: '700' },
  leaderName: { flex: 1, color: night.text, fontSize: 15, fontWeight: '600' },
  leaderSub: { color: night.textMuted, fontSize: 12 },
  leaderValue: { color: night.text, fontSize: 20, fontWeight: '800', minWidth: 32, textAlign: 'right', fontVariant: ['tabular-nums'] },
  weekCard: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, padding: 16 },
  weekPlayer: { width: 84, alignItems: 'center', gap: 4 },
  weekName: { color: night.text, fontSize: 13, fontWeight: '600' },
  weekScore: { color: night.green, fontSize: 16, fontWeight: '800' },
  weekGk: { color: night.gold, fontSize: 11, fontWeight: '700' },
  badgeRow: { paddingVertical: 10, gap: 6, alignItems: 'flex-start' },
  badgeNames: { color: night.textSecondary, fontSize: 14, lineHeight: 20 },
  badge: { backgroundColor: night.goldTint, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: night.gold, fontSize: 12, fontWeight: '600' },
  pairAvatars: { flexDirection: 'row' },
}));
