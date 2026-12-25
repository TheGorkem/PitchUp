import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { leagueTable, roundName, type Fixture } from '@/domain/tournament';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { GlassCard } from './Night';

const teamName = (names: string[], i: number | null) => (i === null ? tr.tournament.tbd : names[i] ?? '?');

export function LeagueTableView({ names, fixtures }: { names: string[]; fixtures: Fixture[] }) {
  const styles = useStyles();
  const c = tr.tournament.cols;
  const rows = leagueTable(names.length, fixtures);
  return (
    <GlassCard style={styles.card}>
      <View style={[styles.tr, styles.head]}>
        <Text style={styles.rank}>#</Text>
        <Text style={[styles.name, styles.th]}>{tr.tournament.table}</Text>
        {[c.played, c.won, c.drawn, c.lost, c.diff].map((h) => <Text key={h} style={[styles.num, styles.th]}>{h}</Text>)}
        <Text style={[styles.pts, styles.th]}>{c.points}</Text>
      </View>
      {rows.map((r, i) => (
        <View key={r.team} testID="league-row" accessibilityLabel={names[r.team]} style={[styles.tr, styles.divider]}>
          <Text style={styles.rank}>{i + 1}</Text>
          <Text style={[styles.name, styles.teamText]} numberOfLines={1}>{names[r.team]}</Text>
          {[r.played, r.won, r.drawn, r.lost].map((n, k) => <Text key={k} style={styles.num}>{n}</Text>)}
          <Text style={styles.num}>{r.gf - r.ga > 0 ? `+${r.gf - r.ga}` : r.gf - r.ga}</Text>
          <Text testID="league-points" style={styles.pts}>{r.points}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

type RowProps = {
  names: string[];
  fixture: Fixture;
  canEdit: boolean;
  knockout?: boolean;
  /** Kaydet: ev sahibi golü, deplasman golü, (elemede berabere ise) kazanan takımın sırası. */
  onSave: (home: number, away: number, winner: number | null) => void;
};

export function FixtureRow({ names, fixture: f, canEdit, knockout, onSave }: RowProps) {
  const { night } = useTheme();
  const styles = useStyles();
  const [editing, setEditing] = useState(false);
  const [h, setH] = useState(f.homeScore ?? 0);
  const [a, setA] = useState(f.awayScore ?? 0);
  const [w, setW] = useState<number | null>(f.winner ?? null);
  const [needWinner, setNeedWinner] = useState(false);
  const played = f.homeScore !== null && f.awayScore !== null;
  const bye = knockout && f.round === 1 && f.away === null && f.home !== null;
  const ready = f.home !== null && f.away !== null;
  const won = (side: number | null) => played && f.winner !== undefined && f.winner !== null && f.winner === side;

  if (bye) {
    return (
      <View style={styles.fixture}>
        <Text style={[styles.side, styles.teamText]}>{teamName(names, f.home)}</Text>
        <Text style={styles.muted}>{tr.tournament.bye}</Text>
      </View>
    );
  }

  if (editing && ready) {
    const stepper = (team: string, v: number, set: (n: number) => void) => (
      <View style={styles.stepRow}>
        <Text style={[styles.side, styles.teamText]} numberOfLines={1}>{team}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.tournament.minus(team)} onPress={() => set(Math.max(0, v - 1))} style={styles.step}>
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <Text style={styles.score}>{v}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.tournament.plus(team)} onPress={() => set(Math.min(99, v + 1))} style={styles.step}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
    );
    const save = () => {
      if (knockout && h === a && w === null) return setNeedWinner(true);
      setEditing(false);
      onSave(h, a, knockout && h === a ? w : null);
    };
    return (
      <View style={[styles.fixture, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
        {stepper(teamName(names, f.home), h, setH)}
        {stepper(teamName(names, f.away), a, setA)}
        {knockout && h === a ? (
          <View style={{ gap: 6 }}>
            {needWinner ? <Text style={{ color: night.orange }}>{tr.tournament.pickWinner}</Text> : null}
            <View style={styles.row}>
              {[f.home!, f.away!].map((side) => (
                <Pressable key={side} accessibilityRole="radio" accessibilityLabel={tr.tournament.winner(names[side])} accessibilityState={{ selected: w === side }}
                  onPress={() => setW(side)} style={[styles.chip, w === side && styles.chipOn]}>
                  <Text style={styles.chipText}>{names[side]}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={() => setEditing(false)} style={styles.chip}>
            <Text style={styles.chipText}>{tr.common.cancel}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={save} style={[styles.chip, styles.saveBtn]}>
            <Text style={styles.saveText}>{tr.common.save}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.fixture}>
      <Text style={[styles.side, styles.teamText, won(f.home) && { color: night.green }]} numberOfLines={1}>{teamName(names, f.home)}</Text>
      <Text style={styles.score}>{played ? `${f.homeScore}–${f.awayScore}` : '–'}</Text>
      <Text style={[styles.side, styles.teamText, { textAlign: 'right' }, won(f.away) && { color: night.green }]} numberOfLines={1}>{teamName(names, f.away)}</Text>
      {canEdit && ready ? (
        <Pressable accessibilityRole="button" onPress={() => setEditing(true)} hitSlop={8}>
          <Text style={styles.edit}>{played ? tr.tournament.edit : tr.tournament.enterScore}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Bracket({ names, fixtures, canEdit, onSave }: { names: string[]; fixtures: (Fixture & { id?: string })[]; canEdit: boolean; onSave: (f: Fixture & { id?: string }, h: number, a: number, w: number | null) => void }) {
  const styles = useStyles();
  const rounds = Math.max(1, ...fixtures.map((f) => f.round));
  const final = fixtures.find((f) => f.round === rounds);
  return (
    <View style={{ gap: 14 }}>
      {final?.winner !== undefined && final?.winner !== null && final.homeScore !== null ? (
        <Text style={styles.champion}>{tr.tournament.champion(names[final.winner])}</Text>
      ) : null}
      {Array.from({ length: rounds }, (_, i) => i + 1).map((r) => (
        <View key={r} style={{ gap: 6 }}>
          <Text style={styles.roundTitle}>{roundName(r, rounds)}</Text>
          <GlassCard style={styles.card}>
            {fixtures.filter((f) => f.round === r).map((f, i) => (
              <View key={`${r}-${f.slot}`} style={i > 0 ? styles.divider : undefined}>
                <FixtureRow names={names} fixture={f} canEdit={canEdit} knockout onSave={(h, a, w) => onSave(f, h, a, w)} />
              </View>
            ))}
          </GlassCard>
        </View>
      ))}
    </View>
  );
}

/** Oyuncuları takımlara dağıtma: dokununca sıradaki takım, son takımdan sonra takımsız. */
export function TeamSplitter({ teamNames, players, assign, onChange }: {
  teamNames: string[];
  players: { id: string; name: string }[];
  assign: Record<string, number>;
  onChange: (a: Record<string, number>) => void;
}) {
  const { night } = useTheme();
  const styles = useStyles();
  const palette = [night.green, night.orange, night.gold, '#4F9BE0', '#C77DDB', '#E0605A', '#5FC9C0', '#B5B85C'];
  return (
    <View style={styles.row}>
      {players.map((p) => {
        const t = assign[p.id];
        const next = () => {
          const n = { ...assign };
          const v = t === undefined ? 0 : t + 1;
          if (v >= teamNames.length) delete n[p.id];
          else n[p.id] = v;
          onChange(n);
        };
        return (
          <Pressable key={p.id} accessibilityRole="button" onPress={next}
            style={[styles.chip, t !== undefined && { borderColor: palette[t % palette.length], borderWidth: 2 }]}>
            <Text style={styles.chipText}>{p.name}</Text>
            <Text style={[styles.mini, t !== undefined && { color: palette[t % palette.length] }]}>
              {t === undefined ? tr.tournament.unassigned : teamNames[t]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((night, glass) => ({
  card: { paddingVertical: 4, paddingHorizontal: 14 },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 4 },
  head: { paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderColor: night.line },
  th: { color: night.textMuted, fontSize: 12, fontWeight: '700' },
  rank: { width: 20, color: night.textMuted, fontSize: 13 },
  name: { flex: 1 },
  teamText: { color: night.text, fontSize: 15, fontWeight: '600' },
  num: { width: 26, textAlign: 'center', color: night.textSecondary, fontSize: 13, fontVariant: ['tabular-nums'] },
  pts: { width: 30, textAlign: 'center', color: night.green, fontSize: 15, fontWeight: '800' },
  fixture: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 },
  side: { flex: 1 },
  score: { color: night.text, fontSize: 17, fontWeight: '800', minWidth: 44, textAlign: 'center', fontVariant: ['tabular-nums'] },
  edit: { color: night.green, fontSize: 13, fontWeight: '600' },
  muted: { color: night.textMuted, fontSize: 13 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: { width: 34, height: 34, borderRadius: 17, backgroundColor: night.fill, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: night.text, fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { ...glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' },
  chipOn: { backgroundColor: night.greenTint, borderColor: night.green },
  chipText: { color: night.text, fontSize: 14, fontWeight: '600' },
  mini: { color: night.textFaint, fontSize: 11 },
  saveBtn: { flex: 1, backgroundColor: night.greenSolid, borderColor: night.greenSolid },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  roundTitle: { color: night.textMuted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  champion: { color: night.gold, fontSize: 20, fontWeight: '800', textAlign: 'center' },
}));
