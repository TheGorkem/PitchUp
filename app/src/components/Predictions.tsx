import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PredictionSummary } from '@/api/predictions';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { TEAM_COLORS } from './TeamBuilder';
import { GlassCard, PressScale } from './Night';

type Player = { id: string; name: string; team: 'A' | 'B' | null };

/** Maç öncesi tahmin kartı: önce form, maç başlayınca kalabalığın tahmini, skor kesinleşince puan tablosu. */
export function PredictionsCard({ summary, players, canManage, ended, onSave, onSetForma, saving, saved }: {
  summary: PredictionSummary;
  players: Player[];
  canManage: boolean;
  ended: boolean;
  onSave: (goals: Record<string, number>, forma: string | null) => void;
  onSetForma: (participantId: string | null) => void;
  saving?: boolean;
  saved?: boolean;
}) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const [goals, setGoals] = useState<Record<string, number>>(summary.mine.goals);
  const [forma, setForma] = useState<string | null>(summary.mine.forma);
  useEffect(() => {
    setGoals(summary.mine.goals);
    setForma(summary.mine.forma);
  }, [summary.mine]);
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '?';
  const color = (id: string) => {
    const t = players.find((p) => p.id === id)?.team;
    return t ? TEAM_COLORS[t] : night.text;
  };
  const bump = (id: string, d: number) =>
    setGoals((g) => {
      const n = Math.max(0, Math.min(9, (g[id] ?? 0) + d));
      const { [id]: _, ...rest } = g;
      return n ? { ...rest, [id]: n } : rest;
    });

  return (
    <GlassCard style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Text style={styles.title}>{tr.predict.title}</Text>
        <Text style={styles.muted}>{summary.open ? tr.predict.hint : summary.voters ? tr.predict.voters(summary.voters) : tr.predict.noCrowd}</Text>
      </View>

      {summary.open ? (
        <>
          <Text style={styles.q}>{tr.predict.goalsQ}</Text>
          {players.map((p) => (
            <View key={p.id} style={styles.row}>
              <Text style={[styles.name, { color: color(p.id) }]} numberOfLines={1}>{p.name}</Text>
              <Step label={tr.predict.minus(p.name)} text="−" onPress={() => bump(p.id, -1)} />
              <Text testID={`pred-${p.id}`} style={styles.count}>{goals[p.id] ?? 0}</Text>
              <Step label={tr.predict.plus(p.name)} text="+" onPress={() => bump(p.id, 1)} />
            </View>
          ))}
          <Text style={styles.q}>{tr.predict.formaQ}</Text>
          <Chips players={players} selected={forma} label={tr.predict.formaPick} onPick={(id) => setForma(forma === id ? null : id)} />
          {saved ? <Text style={styles.ok}>{tr.predict.saved}</Text> : null}
          <PressScale disabled={saving} onPress={() => onSave(goals, forma)} style={styles.save}>
            <Text style={styles.saveText}>{tr.predict.save}</Text>
          </PressScale>
        </>
      ) : (
        <>
          {summary.crowd && Object.keys(summary.crowd.goals).length ? (
            <View style={{ gap: 4 }}>
              <Text style={styles.q}>{tr.predict.goalsQ}</Text>
              {Object.entries(summary.crowd.goals)
                .sort((a, b) => b[1] - a[1])
                .map(([id, avg]) => (
                  <Text key={id} style={[styles.line, { color: color(id) }]}>{tr.predict.crowdGoals(name(id), avg, summary.mine.goals[id])}</Text>
                ))}
            </View>
          ) : null}
          {summary.crowd && Object.keys(summary.crowd.forma).length ? (
            <View style={{ gap: 4 }}>
              <Text style={styles.q}>{tr.predict.formaQ}</Text>
              {Object.entries(summary.crowd.forma)
                .sort((a, b) => b[1] - a[1])
                .map(([id, n]) => (
                  <Text key={id} style={[styles.line, { color: color(id) }, summary.mine.forma === id && styles.mine]}>{tr.predict.formaVotes(name(id), n)}</Text>
                ))}
            </View>
          ) : null}
          {summary.forma_answer ? <Text style={styles.answer}>{tr.predict.answer(name(summary.forma_answer))}</Text> : null}
          {ended && canManage ? (
            <View style={{ gap: 6 }}>
              <Text style={styles.q}>{tr.predict.answerQ}</Text>
              <Chips players={players} selected={summary.forma_answer} label={tr.predict.answerPick}
                onPick={(id) => onSetForma(summary.forma_answer === id ? null : id)} />
            </View>
          ) : null}
          {summary.leaderboard?.length ? (
            <View style={{ gap: 4 }}>
              <Text style={styles.q}>{tr.predict.board}</Text>
              <Text style={styles.muted}>{tr.predict.boardHint}</Text>
              {summary.leaderboard.map((r, i) => (
                <View key={r.user_id} style={styles.row}>
                  <Text style={styles.rank}>{i + 1}</Text>
                  <Text style={styles.name}>{r.name}</Text>
                  <Text style={styles.points}>{tr.predict.points(r.points)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}
    </GlassCard>
  );
}

function Step({ label, text, onPress }: { label: string; text: string; onPress: () => void }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <Pressable accessibilityLabel={label} hitSlop={6} onPress={onPress} style={styles.step}>
      <Text style={styles.stepText}>{text}</Text>
    </Pressable>
  );
}

function Chips({ players, selected, label, onPick }: {
  players: Player[]; selected: string | null; label: (name: string) => string; onPick: (id: string) => void;
}) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.chips}>
      {players.map((p) => (
        <Pressable key={p.id} accessibilityLabel={label(p.name)} accessibilityState={{ selected: selected === p.id }}
          onPress={() => onPick(p.id)} style={[styles.chip, selected === p.id && styles.chipOn]}>
          <Text style={selected === p.id ? styles.chipTextOn : styles.chipText}>{p.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13, lineHeight: 18 },
  q: { color: night.textSecondary, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flex: 1, color: night.text, fontSize: 15, fontWeight: '600' },
  step: { width: 34, height: 34, borderRadius: 17, backgroundColor: night.glassStrong, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: night.text, fontSize: 18, fontWeight: '700' },
  count: { width: 22, textAlign: 'center', color: night.text, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, backgroundColor: night.fill, paddingHorizontal: 14, paddingVertical: 8 },
  chipOn: { backgroundColor: night.gold },
  chipText: { color: night.textSecondary, fontWeight: '600' },
  chipTextOn: { color: night.bg, fontWeight: '700' },
  ok: { color: night.green },
  save: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 50, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  line: { fontSize: 14, fontWeight: '600' },
  mine: { textDecorationLine: 'underline' },
  answer: { color: night.gold, fontWeight: '700' },
  rank: { width: 20, color: night.textMuted, fontWeight: '700' },
  points: { color: night.green, fontWeight: '700' },
}));
