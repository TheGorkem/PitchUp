import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { computeScore, type ScoreGoal } from '@/domain/score';
import type { TeamSide } from '@/domain/types';
import { TEAM_COLORS } from './TeamBuilder';

export type LivePlayer = { id: string; name: string; team: TeamSide | null };
export type NewGoal = { team: TeamSide; scorerId: string; assistId?: string; keyPassId?: string; ownGoal: boolean; minute: number };

type Props = {
  players: LivePlayer[];
  goals: ScoreGoal[];
  pendingCount: number;
  minute: number;
  editable: boolean;
  onGoal: (g: NewGoal) => void;
  onUndo: () => void;
};

const other = (t: TeamSide): TeamSide => (t === 'A' ? 'B' : 'A');

export function LiveScorer({ players, goals, pendingCount, minute, editable, onGoal, onUndo }: Props) {
  const score = computeScore(goals);
  const [team, setTeam] = useState<TeamSide | null>(null);
  const [ownGoal, setOwnGoal] = useState(false);
  const [scorer, setScorer] = useState<string | null>(null);
  const [assist, setAssist] = useState<string | null>(null);
  const [keyPass, setKeyPass] = useState<string | null>(null);

  const open = (t: TeamSide) => {
    setTeam(t);
    setOwnGoal(false);
    setScorer(null);
    setAssist(null);
    setKeyPass(null);
  };
  const save = () => {
    if (!team || !scorer) return;
    onGoal({ team, scorerId: scorer, assistId: assist ?? undefined, keyPassId: keyPass ?? undefined, ownGoal, minute });
    setTeam(null);
  };

  const pickList = (title: string, options: LivePlayer[], value: string | null, set: (id: string | null) => void, optional?: boolean) => (
    <View style={styles.pick}>
      <Text style={styles.pickTitle}>
        {title} {optional ? tr.live.optional : ''}
      </Text>
      <View style={styles.row}>
        {options.map((p) => (
          <Pressable
            key={p.id}
            accessibilityLabel={`${title}: ${p.name}`}
            onPress={() => set(value === p.id ? null : p.id)}
            style={[styles.chip, value === p.id && styles.chipOn]}>
            <Text>{p.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const mates = team ? players.filter((p) => p.team === team) : [];
  const scorerOptions = team ? players.filter((p) => p.team === (ownGoal ? other(team) : team)) : [];
  const assistOptions = mates.filter((p) => p.id !== scorer);
  const keyPassOptions = assistOptions.filter((p) => p.id !== assist);

  return (
    <View style={styles.container}>
      <View style={styles.board}>
        <Text style={[styles.team, { color: TEAM_COLORS.A }]}>{tr.teams.teamName.A}</Text>
        <Text testID="score" style={styles.score}>
          {score.A} – {score.B}
        </Text>
        <Text style={[styles.team, { color: TEAM_COLORS.B }]}>{tr.teams.teamName.B}</Text>
      </View>
      <Text style={styles.minute}>{tr.live.minute(minute)}</Text>
      {pendingCount > 0 ? <Text style={styles.pending}>{tr.live.pending(pendingCount)}</Text> : null}

      {editable && !team ? (
        <View style={styles.row}>
          {(['A', 'B'] as const).map((t) => (
            <Pressable key={t} onPress={() => open(t)} style={[styles.goalButton, { backgroundColor: TEAM_COLORS[t] }]}>
              <Text style={styles.goalText}>{tr.live.goalFor(t)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {editable && team ? (
        <View style={styles.sheet}>
          <Pressable onPress={() => { setOwnGoal(!ownGoal); setScorer(null); setAssist(null); setKeyPass(null); }} style={[styles.chip, ownGoal && styles.chipOn, styles.self]}>
            <Text>{tr.live.ownGoal}</Text>
          </Pressable>
          {pickList(tr.live.scorer, scorerOptions, scorer, (id) => { setScorer(id); if (id === assist) setAssist(null); if (id === keyPass) setKeyPass(null); })}
          {!ownGoal ? pickList(tr.live.assist, assistOptions, assist, (id) => { setAssist(id); if (id === keyPass) setKeyPass(null); }, true) : null}
          {!ownGoal ? pickList(tr.live.keyPass, keyPassOptions, keyPass, setKeyPass, true) : null}
          <View style={styles.row}>
            <Pressable onPress={() => setTeam(null)} style={styles.secondary}>
              <Text>{tr.common.cancel}</Text>
            </Pressable>
            <Pressable onPress={save} disabled={!scorer} style={[styles.primary, !scorer && styles.disabled]}>
              <Text style={styles.goalText}>{tr.common.save}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {editable && !team && goals.some((g) => !g.deleted) ? (
        <Pressable onPress={onUndo} style={styles.secondary}>
          <Text>{tr.live.undo}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, padding: 16 },
  board: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  team: { fontSize: 16, fontWeight: '700', flex: 1, textAlign: 'center' },
  score: { fontSize: 48, fontWeight: '800' },
  minute: { textAlign: 'center', color: '#555' },
  pending: { textAlign: 'center', color: '#b9770e' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goalButton: { flex: 1, borderRadius: 12, paddingVertical: 28, alignItems: 'center' },
  goalText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sheet: { gap: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12 },
  self: { alignSelf: 'flex-start' },
  pick: { gap: 6 },
  pickTitle: { fontWeight: '600' },
  chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  chipOn: { backgroundColor: '#d5f5e3', borderColor: '#1e8449' },
  primary: { flex: 1, backgroundColor: '#1e8449', borderRadius: 8, padding: 14, alignItems: 'center' },
  secondary: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 14, alignItems: 'center' },
  disabled: { opacity: 0.5 },
});
