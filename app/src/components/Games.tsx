import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SQUAD_SIZE, type DuelRow, type SquadRow } from '@/domain/games';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { Avatar, GlassCard, PressScale, PrimaryButton } from './Night';

type Player = { id: string; name: string; photoUrl?: string | null };

export function DuelCard({ a, b, onVote, onSkip }: { a: Player; b: Player; onVote: (winner: string, loser: string) => void; onSkip: () => void }) {
  const styles = useStyles();
  const side = (p: Player, other: Player) => (
    <View style={{ flex: 1 }}>
      <PressScale onPress={() => onVote(p.id, other.id)} accessibilityLabel={tr.games.pick(p.name)} style={styles.duelSide}>
        <Avatar name={p.name} id={p.id} size={72} photoUrl={p.photoUrl} />
        <Text style={styles.duelName} numberOfLines={1}>{p.name}</Text>
      </PressScale>
    </View>
  );
  return (
    <GlassCard style={styles.duel}>
      <View style={styles.duelRow}>
        {side(a, b)}
        <Text style={styles.vs}>VS</Text>
        {side(b, a)}
      </View>
      <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8} style={{ alignSelf: 'center' }}>
        <Text style={styles.link}>{tr.games.skip}</Text>
      </Pressable>
    </GlassCard>
  );
}

export function DuelRankingList({ rows, names }: { rows: DuelRow[]; names: Record<string, string> }) {
  const styles = useStyles();
  if (!rows.length) return <Text style={styles.muted}>{tr.games.noVotes}</Text>;
  return (
    <GlassCard style={styles.list}>
      {rows.map((r, i) => (
        <View key={r.userId} style={[styles.row, i > 0 && styles.divider]}>
          <Text style={styles.rank}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{names[r.userId] ?? '?'}</Text>
            <Text style={styles.muted}>{tr.games.record(r.wins, r.losses)}</Text>
          </View>
          <Text style={styles.value}>%{r.pct}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

export function SquadPicker({ players, initial, locked, onSave, busy }: {
  players: Player[];
  initial: string[];
  locked: boolean;
  onSave: (ids: string[]) => void;
  busy?: boolean;
}) {
  const styles = useStyles();
  const [picked, setPicked] = useState<string[]>(initial);
  // Kurulmuş kadro ayın ilk maçından sonra değişmez; kadrosu olmayan yine de kurabilir.
  const late = locked && initial.length === 0;
  const frozen = locked && !late;
  const toggle = (id: string) => {
    if (frozen) return;
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= SQUAD_SIZE ? p : [...p, id]));
  };
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.count}>{tr.games.squadCount(picked.length)}</Text>
      <View style={styles.chips}>
        {players.map((p) => {
          const on = picked.includes(p.id);
          return (
            <Pressable key={p.id} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: frozen }} onPress={() => toggle(p.id)}
              style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{p.name}</Text>
            </Pressable>
          );
        })}
      </View>
      {late ? <Text style={styles.muted}>{tr.games.lateHint}</Text> : null}
      {frozen ? (
        <Text style={styles.muted}>{tr.games.locked}</Text>
      ) : (
        <PrimaryButton label={tr.games.saveSquad} onPress={() => onSave(picked)} disabled={busy || picked.length === 0} />
      )}
    </View>
  );
}

export function SquadTableView({ rows, names }: { rows: SquadRow[]; names: Record<string, string> }) {
  const styles = useStyles();
  if (!rows.length) return <Text style={styles.muted}>{tr.games.noSquads}</Text>;
  return (
    <GlassCard style={styles.list}>
      {rows.map((r, i) => (
        <View key={r.userId} style={[styles.row, i > 0 && styles.divider]}>
          <Text style={styles.rank}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{names[r.userId] ?? '?'}</Text>
            {r.best && r.best.points > 0 ? <Text style={styles.muted}>{tr.games.best(names[r.best.playerId] ?? '?', r.best.points)}</Text> : null}
          </View>
          <Text style={styles.value}>{r.points}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

const useStyles = makeStyles((night, glass) => ({
  duel: { padding: 18, gap: 14 },
  duelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  duelSide: { alignItems: 'center', gap: 10, paddingVertical: 18, borderRadius: radius.card, backgroundColor: night.fill },
  duelName: { color: night.text, fontSize: 16, fontWeight: '700', maxWidth: '90%' },
  vs: { color: night.textMuted, fontWeight: '900', fontSize: 14, letterSpacing: 1 },
  link: { color: night.green, fontWeight: '600', fontSize: 14 },
  list: { paddingHorizontal: 14, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderColor: night.line },
  rank: { width: 20, color: night.textMuted, fontSize: 14, fontWeight: '700' },
  name: { color: night.text, fontSize: 16, fontWeight: '600' },
  value: { color: night.green, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  muted: { color: night.textMuted, fontSize: 13 },
  count: { color: night.textSecondary, fontSize: 14, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { ...glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
  chipOn: { backgroundColor: night.greenTint, borderColor: night.green },
  chipText: { color: night.text, fontSize: 14, fontWeight: '600' },
  chipTextOn: { color: night.green },
}));
