import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { lineWarnings, scoreFromLines, type StatLine } from '@/domain/score';
import type { TeamSide } from '@/domain/types';
import { TEAM_COLORS } from '@/components/TeamBuilder';

export type EntryPlayer = { id: string; name: string; team: TeamSide };
export type LineInput = { participant_id: string; goals: number; assists: number; key_passes: number };
type Counts = { goals: number; assists: number; keyPasses: number };
type Props = {
  players: EntryPlayer[];
  initial?: Record<string, Counts>;
  onSubmit: (lines: LineInput[]) => void;
  saving?: boolean;
};

const ZERO: Counts = { goals: 0, assists: 0, keyPasses: 0 };

export function ScoreEntry({ players, initial, onSubmit, saving }: Props) {
  const [counts, setCounts] = useState<Record<string, Counts>>(initial ?? {});
  const [tab, setTab] = useState<TeamSide>('A');
  const [keyOn, setKeyOn] = useState(true);
  const c = (id: string) => counts[id] ?? ZERO;
  const lines: StatLine[] = players.map((p) => ({ participantId: p.id, team: p.team, ...c(p.id) }));
  const score = scoreFromLines(lines);
  const warnings = lineWarnings(lines);
  const bump = (id: string, k: keyof Counts, d: number) =>
    setCounts((prev) => ({ ...prev, [id]: { ...(prev[id] ?? ZERO), [k]: Math.max(0, (prev[id] ?? ZERO)[k] + d) } }));

  const stepper = (p: EntryPlayer, k: keyof Counts, label: string) => (
    <View style={styles.stepper}>
      <Text style={styles.small}>{label}</Text>
      <View style={styles.stepRow}>
        <Pressable accessibilityLabel={tr.score.minus(p.name, label)} onPress={() => bump(p.id, k, -1)} style={styles.minus}>
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <Text style={styles.count}>{c(p.id)[k]}</Text>
        <Pressable accessibilityLabel={tr.score.plus(p.name, label)} onPress={() => bump(p.id, k, 1)} style={styles.plus}>
          <Text style={[styles.stepText, { color: '#fff' }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );

  const submit = () => {
    if (warnings.length) return;
    onSubmit(
      players
        .filter((p) => c(p.id).goals || c(p.id).assists || (keyOn && c(p.id).keyPasses))
        .map((p) => ({ participant_id: p.id, goals: c(p.id).goals, assists: c(p.id).assists, key_passes: keyOn ? c(p.id).keyPasses : 0 })),
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.kicker}>{tr.score.header}</Text>
        <View style={styles.scoreRow}>
          <Text style={styles.team}>{tr.teams.teamName.A}</Text>
          <Text style={styles.score}>{`${score.A} – ${score.B}`}</Text>
          <Text style={styles.team}>{tr.teams.teamName.B}</Text>
        </View>
        <Text style={styles.hint}>{tr.score.hint}</Text>
      </View>
      <View style={styles.tabs}>
        {(['A', 'B'] as const).map((t) => (
          <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]}>
            <Text style={{ color: TEAM_COLORS[t], fontWeight: '700' }}>{tr.teams.teamName[t]}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: keyOn }} onPress={() => setKeyOn(!keyOn)} style={styles.toggle}>
        <Text>{tr.score.keyPassToggle}</Text>
        <View style={[styles.track, keyOn && styles.trackOn]} />
      </Pressable>
      {players
        .filter((p) => p.team === tab)
        .map((p) => (
          <View key={p.id} style={styles.row}>
            <Text style={styles.name}>{p.name}</Text>
            {stepper(p, 'goals', tr.score.goals)}
            {stepper(p, 'assists', tr.score.assists)}
            {keyOn ? stepper(p, 'keyPasses', tr.score.keyPasses) : null}
          </View>
        ))}
      {warnings.map((t) => (
        <Text key={t} accessibilityRole="alert" style={styles.warn}>
          {tr.score.assistWarning(tr.teams.teamName[t])}
        </Text>
      ))}
      <Pressable
        accessibilityRole="button"
        disabled={saving || warnings.length > 0}
        onPress={submit}
        style={[styles.submit, (saving || warnings.length > 0) && styles.disabled]}>
        <Text style={styles.submitText}>{tr.score.submit}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  header: { backgroundColor: '#0E2A1E', padding: 20, gap: 10 },
  kicker: { color: '#C8F169', fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  team: { color: '#fff', fontWeight: '600', flex: 1, textAlign: 'center' },
  score: { color: '#fff', fontSize: 48, fontWeight: '800' },
  hint: { color: '#CFE0D6', fontSize: 13, textAlign: 'center' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#E4ECE6', borderRadius: 12, padding: 4 },
  tab: { flex: 1, height: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: '#fff' },
  toggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, minHeight: 44 },
  track: { width: 40, height: 24, borderRadius: 12, backgroundColor: '#A9B8AF' },
  trackOn: { backgroundColor: '#17784A' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ccc' },
  name: { flex: 1, fontWeight: '600' },
  stepper: { alignItems: 'center', gap: 2 },
  small: { fontSize: 11, color: '#5B6B62', fontWeight: '600' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  minus: { width: 32, height: 36, borderRadius: 8, borderWidth: 1, borderColor: '#C9D4CD', alignItems: 'center', justifyContent: 'center' },
  plus: { width: 32, height: 36, borderRadius: 8, backgroundColor: '#17784A', alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18, fontWeight: '600' },
  count: { minWidth: 24, textAlign: 'center', fontWeight: '700' },
  warn: { marginHorizontal: 16, color: '#8A3A06', backgroundColor: '#FCEBDD', borderRadius: 10, padding: 10 },
  submit: { marginHorizontal: 16, backgroundColor: '#0E2A1E', borderRadius: 14, height: 52, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#C8F169', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.5 },
});
