import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { mulberry32, previewMatch, simulateMatch, tallyMatch, type SimPlayer } from '@/domain/simulate';
import { defaultCard, type CardValues } from '@/domain/cards';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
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
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const p = useMemo(() => previewMatch(a, b, minutes, 1000, seed), [a, b, minutes, seed]);
  const [run, setRun] = useState(0);
  const [all, setAll] = useState(false);
  const sample = useMemo(() => simulateMatch(a, b, minutes, mulberry32(seed + 7919 * (run + 1))), [a, b, minutes, seed, run]);
  const tally = useMemo(() => tallyMatch(sample.events), [sample]);
  const outlook = all ? p.players : p.players.slice(0, 6);
  const seg = (flex: number, color: string) => (flex > 0 ? <View style={{ flex, backgroundColor: color }} /> : null);

  return (
    <GlassCard style={{ gap: 14 }}>
      <View style={{ gap: 2 }}>
        <Text style={styles.title}>{tr.preview.title}</Text>
        <Text style={styles.muted}>{tr.preview.hint}</Text>
      </View>

      <View style={styles.bar}>
        {seg(p.pA, TEAM_COLORS.A)}
        {seg(p.pDraw, night.textFaint)}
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

      <View style={styles.section}>
        <View>
          <Text style={styles.factLabel}>{tr.preview.whoTitle}</Text>
          <Text style={styles.muted}>{tr.preview.whoHint}</Text>
        </View>
        <View style={styles.tr}>
          <View style={styles.dot} />
          <Text style={[styles.cellName, styles.th]} />
          <Text style={[styles.cell, styles.th]}>{tr.preview.colGoal}</Text>
          <Text style={[styles.cell, styles.th]}>{tr.preview.colAssist}</Text>
          <Text style={[styles.cell, styles.th]}>{tr.preview.colChance}</Text>
        </View>
        {outlook.map((o) => (
          <View key={o.id} testID="outlook-row" style={styles.tr}>
            <View style={[styles.dot, { backgroundColor: TEAM_COLORS[o.side] }]} />
            <Text testID="outlook-name" style={styles.cellName} numberOfLines={1}>{o.name}</Text>
            <Text style={styles.cell}>{o.goals.toFixed(1)}</Text>
            <Text style={styles.cell}>{o.assists.toFixed(1)}</Text>
            <Text style={[styles.cell, { color: night.green }]}>{`${o.scoreChance}%`}</Text>
          </View>
        ))}
        {p.players.length > 6 ? (
          <PressScale onPress={() => setAll((x) => !x)}>
            <Text style={styles.more}>{all ? tr.preview.showLess : tr.preview.showAll}</Text>
          </PressScale>
        ) : null}
      </View>

      <View style={styles.section}>
        <View style={styles.sampleHead}>
          <Text style={styles.factLabel}>{tr.preview.sample}</Text>
          <Text testID="sample-score" style={styles.sampleScore}>{`${sample.score[0]}–${sample.score[1]}`}</Text>
        </View>
        {tally.length ? (
          tally.map((t) => (
            <Text key={t.id} testID="sample-line" style={[styles.event, { color: TEAM_COLORS[t.side] }]}>
              {`${t.name}: ${tr.preview.tally(t.goals, t.assists)}`}
            </Text>
          ))
        ) : (
          <Text style={styles.muted}>{tr.preview.noGoals}</Text>
        )}
        <PressScale style={styles.replay} onPress={() => setRun((r) => r + 1)}>
          <Text style={styles.replayText}>{tr.preview.replay}</Text>
        </PressScale>
      </View>
      {noCardCount > 0 ? <Text style={styles.muted}>{tr.preview.noCardNote}</Text> : null}
    </GlassCard>
  );
}

function Pct({ value, label, color, testID }: { value: number; label: string; color: string; testID: string }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text testID={testID} style={[styles.pct, { color }]}>{`${value}%`}</Text>
      <Text style={styles.pctLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13, lineHeight: 18 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: night.fill },
  row: { flexDirection: 'row', gap: 10 },
  pct: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pctLabel: { color: night.textMuted, fontSize: 12 },
  fact: { flex: 1, backgroundColor: night.fill, borderRadius: radius.control, padding: 12, gap: 2 },
  factLabel: { color: night.textMuted, fontSize: 12, fontWeight: '600' },
  factValue: { color: night.text, fontSize: 18, fontWeight: '700' },
  actual: { color: night.gold, fontWeight: '700', textAlign: 'center' },
  section: { gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: night.line, paddingTop: 12 },
  sampleHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sampleScore: { color: night.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  event: { fontSize: 14, fontWeight: '600' },
  tr: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  th: { color: night.textMuted, fontSize: 11, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cellName: { flex: 1, color: night.text, fontSize: 14, fontWeight: '600' },
  cell: { width: 48, textAlign: 'right', color: night.textSecondary, fontSize: 14, fontVariant: ['tabular-nums'] },
  more: { color: night.green, fontWeight: '600', paddingVertical: 4 },
  replay: { alignSelf: 'flex-start', marginTop: 4, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: night.glassStrong },
  replayText: { color: night.text, fontWeight: '600' },
}));

/** Maç detayındaki katılımcılardan ve grup kartlarından önizleme kurar. */
export function MatchPreviewFor({ matchId, playing, cards, nameOf, minutes, actual }: {
  matchId: string;
  playing: { id: string; user_id: string | null; team: 'A' | 'B' | null; slot: string | null }[];
  cards: Record<string, { values: CardValues; position: string }>;
  nameOf: (p: { id: string }) => string;
  minutes: number;
  actual?: [number, number];
}) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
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
