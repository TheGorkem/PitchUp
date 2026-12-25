import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PitchPlayer } from '@/components/Pitch';
import { TEAM_COLORS } from '@/components/TeamBuilder';
import { pitchSlots, type FormationKey } from '@/domain/formations';
import type { TeamSide } from '@/domain/types';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

export type LineupTeam = { formation: FormationKey; players: PitchPlayer[]; captainId: string | null };

type Props = {
  venue: string;
  when: string;
  teams: Record<TeamSide, LineupTeam>;
};

/** Sahadaki yeri (0–1): Yeşiller alt yarıda kendi kalesine doğru, Turuncular üst yarıda aynalanmış. */
export function fullPitchPoint(side: TeamSide, p: { x: number; y: number }) {
  return side === 'A' ? { x: p.x, y: 0.5 + p.y * 0.5 } : { x: 1 - p.x, y: 0.5 - p.y * 0.5 };
}

/** Paylaşılacak kadro resmi: iki takım tek sahada karşı karşıya, hikâye oranında (9:16). */
export const LineupShareCard = forwardRef<ComponentRef<typeof View>, Props>(function LineupShareCard({ venue, when, teams }, ref) {
  const styles = useStyles();
  const tokens = (side: TeamSide) => {
    const t = teams[side];
    const slots = pitchSlots(t.formation, t.players.map((p) => p.slot));
    return t.players.flatMap((p) => {
      const s = slots.find((x) => x.id === p.slot);
      if (!s) return [];
      const at = fullPitchPoint(side, s);
      return [
        <View key={p.id} style={[styles.at, { left: `${at.x * 100}%`, top: `${at.y * 100}%` }]}>
          <View style={[styles.token, { backgroundColor: TEAM_COLORS[side] }]}>
            <Text numberOfLines={1} style={styles.tokenText}>{p.name}</Text>
            {p.id === t.captainId ? <Text style={styles.armband}>C</Text> : null}
          </View>
        </View>,
      ];
    });
  };
  const header = (side: TeamSide) => {
    const t = teams[side];
    const bench = t.players.filter((p) => !p.slot);
    return (
      <View style={styles.teamHead}>
        <View style={styles.teamRow}>
          <Text style={[styles.teamName, { color: TEAM_COLORS[side] }]}>{tr.teams.teamName[side]}</Text>
          <Text style={styles.formation}>{t.formation === 'custom' ? tr.teams.custom : t.formation}</Text>
        </View>
        {bench.length ? <Text style={styles.bench} numberOfLines={1}>{tr.share.bench(bench.map((p) => p.name).join(', '))}</Text> : null}
      </View>
    );
  };
  return (
    <View ref={ref} collapsable={false} style={styles.card} testID="lineup-card">
      <Text style={styles.kicker}>{tr.share.lineupKicker}</Text>
      <Text style={styles.venue} numberOfLines={1}>{venue}</Text>
      <Text style={styles.when}>{when}</Text>
      {header('B')}
      <View style={styles.pitch}>
        <View style={[styles.box, styles.boxTop]} />
        <View style={[styles.goal, styles.goalTop]} />
        <View style={styles.half} />
        <View style={styles.circle} />
        <View style={[styles.box, styles.boxBottom]} />
        <View style={[styles.goal, styles.goalBottom]} />
        {tokens('B')}
        {tokens('A')}
      </View>
      {header('A')}
      <Text style={styles.brand}>{tr.share.brand}</Text>
    </View>
  );
});

const line = 'rgba(255,255,255,0.16)';
const useStyles = makeStyles((night, glass, primaryGlow) => ({
  card: { width: 360, aspectRatio: 9 / 16, backgroundColor: night.bg, padding: 18, gap: 6 },
  kicker: { color: night.green, fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  venue: { color: night.text, fontSize: 24, fontWeight: '800' },
  when: { color: night.textSecondary, fontSize: 14, marginBottom: 4 },
  teamHead: { gap: 2 },
  teamRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  teamName: { fontSize: 17, fontWeight: '800' },
  formation: { color: night.textMuted, fontSize: 13, fontWeight: '600' },
  bench: { color: night.textMuted, fontSize: 12 },
  pitch: { flex: 1, backgroundColor: '#17392A', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(91,227,166,0.15)' },
  half: { position: 'absolute', left: 0, right: 0, top: '50%', height: 1, backgroundColor: line },
  circle: { position: 'absolute', left: '50%', top: '50%', width: 70, height: 70, marginLeft: -35, marginTop: -35, borderRadius: 35, borderWidth: 1, borderColor: line },
  box: { position: 'absolute', left: '22%', width: '56%', height: 46, borderWidth: 1, borderColor: line },
  boxTop: { top: 0, borderTopWidth: 0 },
  boxBottom: { bottom: 0, borderBottomWidth: 0 },
  goal: { position: 'absolute', left: '35%', width: '30%', height: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  goalTop: { top: 0, borderTopWidth: 0 },
  goalBottom: { bottom: 0, borderBottomWidth: 0 },
  at: { position: 'absolute', width: 74, height: 28, marginLeft: -37, marginTop: -14 },
  token: { height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  tokenText: { fontSize: 11, fontWeight: '700', color: '#0F1513' },
  armband: {
    position: 'absolute', top: -7, right: -4, fontSize: 10, fontWeight: '800', color: '#0F1513', backgroundColor: '#F2C94C',
    borderRadius: 7, overflow: 'hidden', paddingHorizontal: 4,
  },
  brand: { color: night.textFaint, fontSize: 12, textAlign: 'center' },
}));
