import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { mulberry32, previewMatch, simulateMatch, type SimPlayer } from '@/domain/simulate';
import { defaultCard, type CardValues } from '@/domain/cards';
import { tr } from '@/i18n/tr';
import { night, radius } from '@/theme';
import { TEAM_COLORS } from './TeamBuilder';
import { GlassCard, PressScale } from './Night';

/** Kartlardan maç önizlemesi: kazanma ihtimali, en olası skor, golcü ve örnek maçın anları. */
export function MatchPreview({ a, b, minutes, seed = Date.now(), actual, noCardCount = 0 }: {
  a: SimPlayer[];
  b: SimPlayer[];
  minutes: number;
  seed?: number;
  actual?: [number, number];
  noCardCount?: number;
}) {
  const p = useMemo(() => previewMatch(a, b, minutes, 1000, seed), [a, b, minutes, seed]);
  const [run, setRun] = useState(0);
  const sample = useMemo(() => simulateMatch(a, b, minutes, mulberry32(seed + 7919 * (run + 1))), [a, b, minutes, seed, run]);
  const seg = (flex: number, color: string) => (flex > 0 ? <View style={{ flex, backgroundColor: color }} /> : null);

  return (
    <GlassCard style={{ gap: 14 }}>
      <View style={{ gap: 2 }}>
        <Text style={styles.title}>{tr.preview.title}</Text>
        <Text style={styles.muted}>{tr.preview.hint}</Text>
      </View>

      <View style={styles.bar}>
        {seg(p.pA, TEAM_COLORS.A)}
        {seg(p.pDraw, 'rgba(255,255,255,0.25)')}
        {seg(p.pB, TEAM_COLORS.B)}
      </View>
      <View style={styles.row}>
        <Pct testID="pct-A" value={p.pA} label={tr.preview.win(tr.teams.teamName.A)} color={TEAM_COLORS.A} />
        <Pct testID="pct-draw" value={p.pDraw} label={tr.preview.draw} color={night.textSecondary} />
        <Pct testID="pct-B" value={p.pB} label={tr.preview.win(tr.teams.teamName.B)} color={TEAM_COLORS.B} />
      </View>

      <View style={styles.row}>
        <View style={styles.fact}>
          <Text style={styles.factLabel}>{tr.preview.likely}</Text>
          <Text style={styles.factValue}>{`${p.likelyScore[0]}–${p.likelyScore[1]}`}</Text>
        </View>
        {p.topScorer ? (
          <View style={styles.fact}>
            <Text style={styles.factLabel}>{tr.preview.topScorer}</Text>
            <Text style={styles.factValue} numberOfLines={1}>{p.topScorer.name}</Text>
          </View>
        ) : null}
      </View>
      {actual ? (
        <Text style={styles.actual}>{tr.preview.actual(p.likelyScore[0], p.likelyScore[1], actual[0], actual[1])}</Text>
      ) : null}

      <View style={styles.sample}>
        <View style={styles.sampleHead}>
          <Text style={styles.factLabel}>{tr.preview.sample}</Text>
          <Text testID="sample-score" style={styles.sampleScore}>{`${sample.score[0]}–${sample.score[1]}`}</Text>
        </View>
        {sample.events.slice(0, 6).map((e, i) => (
          <Text key={i} style={[styles.event, { color: TEAM_COLORS[e.side] }]}>
            {tr.preview.goal(e.minute, e.scorer, e.assist)}
          </Text>
        ))}
        <PressScale style={styles.replay} onPress={() => setRun((r) => r + 1)}>
          <Text style={styles.replayText}>{tr.preview.replay}</Text>
        </PressScale>
      </View>
      {noCardCount > 0 ? <Text style={styles.muted}>{tr.preview.noCardNote}</Text> : null}
    </GlassCard>
  );
}

function Pct({ value, label, color, testID }: { value: number; label: string; color: string; testID: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text testID={testID} style={[styles.pct, { color }]}>{`${value}%`}</Text>
      <Text style={styles.pctLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13, lineHeight: 18 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.08)' },
  row: { flexDirection: 'row', gap: 10 },
  pct: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pctLabel: { color: night.textMuted, fontSize: 12 },
  fact: { flex: 1, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: radius.control, padding: 12, gap: 2 },
  factLabel: { color: night.textMuted, fontSize: 12, fontWeight: '600' },
  factValue: { color: night.text, fontSize: 18, fontWeight: '700' },
  actual: { color: night.gold, fontWeight: '700', textAlign: 'center' },
  sample: { gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 12 },
  sampleHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sampleScore: { color: night.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  event: { fontSize: 14, fontWeight: '600' },
  replay: { alignSelf: 'flex-start', marginTop: 4, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: night.glassStrong },
  replayText: { color: night.text, fontWeight: '600' },
});

/** Maç detayındaki katılımcılardan ve grup kartlarından önizleme kurar. */
export function MatchPreviewFor({ matchId, playing, cards, nameOf, minutes, actual }: {
  matchId: string;
  playing: { id: string; user_id: string | null; team: 'A' | 'B' | null; slot: string | null }[];
  cards: Record<string, { values: CardValues; position: string }>;
  nameOf: (p: { id: string }) => string;
  minutes: number;
  actual?: [number, number];
}) {
  const key = playing.map((p) => `${p.id}:${p.team}:${p.slot}`).join(',') + Object.keys(cards).length;
  const teams = useMemo(() => {
    const toSim = (t: 'A' | 'B'): SimPlayer[] =>
      playing.filter((p) => p.team === t).map((p) => {
        const c = p.user_id ? cards[p.user_id] : undefined;
        return { id: p.id, name: nameOf(p), values: c?.values ?? defaultCard(), isGk: p.slot ? p.slot === 'gk' : c?.position === 'gk' };
      });
    return { a: toSim('A'), b: toSim('B') };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const missing = playing.filter((p) => p.team && !(p.user_id && cards[p.user_id])).length;
  let seed = 0;
  for (const ch of matchId) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return <MatchPreview a={teams.a} b={teams.b} minutes={minutes} seed={seed} actual={actual} noCardCount={missing} />;
}
