import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { lineWarnings, scoreFromLines, type StatLine } from '@/domain/score';
import type { TeamSide } from '@/domain/types';
import { TEAM_COLORS } from '@/components/TeamBuilder';
import { ToggleRow } from '@/components/Night';
import { makeStyles, radius, useTheme } from '@/theme';
import Animated, { ZoomIn } from 'react-native-reanimated';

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
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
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
          <Text style={[styles.stepText, { color: night.bg }]}>+</Text>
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
          <View style={styles.scoreNums} accessible accessibilityLabel={`${score.A} – ${score.B}`}>
            {/* Skor değişince sayı küçük bir zıplamayla yeniden gelir. */}
            <Animated.Text key={`a${score.A}`} entering={ZoomIn.springify().damping(12)} style={styles.score}>
              {score.A}
            </Animated.Text>
            <Text style={styles.score}>–</Text>
            <Animated.Text key={`b${score.B}`} entering={ZoomIn.springify().damping(12)} style={styles.score}>
              {score.B}
            </Animated.Text>
          </View>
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
      <ToggleRow label={tr.score.keyPassToggle} hint={tr.score.keyPassHint} value={keyOn} onChange={setKeyOn} />
      {players
        .filter((p) => p.team === tab)
        .map((p) => (
          <View key={p.id} style={styles.row}>
            <Text style={styles.name}>{p.name}</Text>
            <View style={styles.steppers}>
              {stepper(p, 'goals', tr.score.goals)}
              {stepper(p, 'assists', tr.score.assists)}
              {keyOn ? stepper(p, 'keyPasses', tr.score.keyPasses) : null}
            </View>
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
        style={[styles.submit, primaryGlow, (saving || warnings.length > 0) && styles.disabled]}>
        <Text style={styles.submitText}>{tr.score.submit}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { gap: 14, padding: 20 },
  header: { ...glass, borderRadius: radius.card, padding: 20, gap: 10, backgroundColor: 'rgba(52,211,140,0.08)', borderColor: 'rgba(91,227,166,0.2)' },
  kicker: { color: night.green, fontWeight: '700', fontSize: 12, letterSpacing: 1, textAlign: 'center' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  team: { color: night.text, fontWeight: '600', flex: 1, textAlign: 'center' },
  scoreNums: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  score: { color: night.text, fontSize: 52, fontWeight: '800' },
  hint: { color: night.textMuted, fontSize: 13, textAlign: 'center' },
  tabs: { ...glass, flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  tab: { flex: 1, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: night.glassStrong },
  row: { ...glass, gap: 10, borderRadius: radius.row, padding: 14 },
  steppers: { flexDirection: 'row', gap: 8 },
  name: { fontWeight: '600', color: night.text, fontSize: 15 },
  // Sütunlar satırı eşit paylaşır; kilit pas kapanınca kalan ikisi boşluğu doldurur.
  stepper: { flex: 1, alignItems: 'center', gap: 6 },
  small: { fontSize: 11, color: night.textMuted, fontWeight: '600' },
  stepRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 12, backgroundColor: night.fill },
  minus: { width: 36, flexShrink: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 36, flexShrink: 1, height: 40, borderRadius: 12, backgroundColor: night.green, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18, fontWeight: '700', color: night.text },
  count: { minWidth: 22, textAlign: 'center', fontWeight: '700', color: night.text, fontSize: 16 },
  warn: { color: night.orange, backgroundColor: night.orangeTint, borderRadius: radius.control, padding: 12 },
  submit: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 17 },
  disabled: { opacity: 0.5 },
}));
