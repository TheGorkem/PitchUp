import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar, GlassCard, PillSwitch, PressScale } from '@/components/Night';
import { useOnline } from '@/components/OfflineBanner';
import { bestOf, GAME_IDS, GUEST, type GameId } from '@/domain/arcade';
import { useArcadeBoard } from '@/hooks/useArcade';
import { useMyGroups } from '@/hooks/useGroups';
import { tr } from '@/i18n/tr';
import { useScores } from '@/lib/arcadeStore';
import { makeStyles, radius } from '@/theme';

const ICON: Record<GameId, string> = { penalty: '🥅', freekick: '🎯', save: '🧤', juggle: '⚽' };

/** Oyun listesi; giriş yapılmışsa altında sıralama. */
export function ArcadeHome({ uid }: { uid: string | undefined }) {
  const styles = useStyles();
  const scores = useScores();
  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Text style={styles.hint}>{tr.arcade.hint}</Text>
      <View style={styles.grid}>
        {GAME_IDS.map((g) => {
          const best = bestOf(scores, uid ?? GUEST, g);
          return (
            <View key={g} style={styles.cell}>
              <PressScale onPress={() => router.push(`/arcade/${g}`)} accessibilityLabel={tr.arcade.games[g].name} style={styles.game}>
                <Text style={styles.icon}>{ICON[g]}</Text>
                <Text style={styles.name}>{tr.arcade.games[g].name}</Text>
                <Text style={styles.muted}>{tr.arcade.games[g].hint}</Text>
                <Text style={best ? styles.best : styles.muted}>{best ? tr.arcade.best(best) : tr.arcade.noBest}</Text>
              </PressScale>
            </View>
          );
        })}
      </View>
      {uid ? <Board uid={uid} /> : <Text style={styles.hint}>{tr.arcade.guestHint}</Text>}
    </ScrollView>
  );
}

function Chips<T extends string | null>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value ?? ''} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={[styles.chip, on && styles.chipOn]}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

type Period = 'week' | 'all';

function Board({ uid }: { uid: string }) {
  const styles = useStyles();
  const online = useOnline();
  const groups = useMyGroups();
  const [game, setGame] = useState<GameId>('penalty');
  const [group, setGroup] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('week');
  const { rows, isPending, isError } = useArcadeBoard(uid, game, group, period === 'week');
  // Sunucu listesi yokken yalnızca kendi skorum görünür; neden tek kişi olduğu da yazılır.
  const note = !isPending && !isError ? null : !online ? tr.arcade.offline : isError ? tr.arcade.failed : null;
  return (
    <>
      <Text style={styles.section}>{tr.arcade.board}</Text>
      <PillSwitch<Period> height={40} strong={false} value={period} onChange={setPeriod}
        options={(['week', 'all'] as Period[]).map((p) => ({ value: p, label: tr.arcade.period[p] }))} />
      <Chips value={game} onChange={setGame} options={GAME_IDS.map((g) => ({ value: g, label: tr.arcade.games[g].name }))} />
      {groups.data?.length ? (
        <Chips<string | null> value={group} onChange={setGroup}
          options={[{ value: null, label: tr.arcade.friends }, ...groups.data.map((g) => ({ value: g.id, label: g.name }))]} />
      ) : null}
      {rows.length ? (
        <GlassCard style={styles.list}>
          {rows.map((r, i) => (
            <View key={r.userId} testID="board-row" style={[styles.row, i > 0 && styles.divider]}>
              <Text style={styles.rank}>{r.rank}</Text>
              <Avatar name={r.name} id={r.userId} size={34} photoUrl={r.photoUrl} />
              <Text style={[styles.rowName, r.userId === uid && styles.me]} numberOfLines={1}>{r.userId === uid ? tr.arcade.you : r.name}</Text>
              <Text style={styles.value}>{r.best}</Text>
            </View>
          ))}
        </GlassCard>
      ) : isPending && online ? (
        <ActivityIndicator />
      ) : !note ? (
        <Text style={styles.hint}>{tr.arcade.empty}</Text>
      ) : null}
      {note ? <Text style={styles.hint}>{note}</Text> : null}
    </>
  );
}

const useStyles = makeStyles((night, glass) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 20, gap: 14, paddingBottom: 48 },
  hint: { color: night.textMuted, fontSize: 14, lineHeight: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { flexBasis: '46%', flexGrow: 1 },
  game: { ...glass, borderRadius: radius.row, padding: 16, gap: 5, minHeight: 150 },
  icon: { fontSize: 30 },
  name: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13 },
  best: { color: night.green, fontSize: 13, fontWeight: '700' },
  section: { color: night.text, fontSize: 20, fontWeight: '800', marginTop: 10 },
  chipScroll: { marginHorizontal: -20, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 20 },
  chip: { ...glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
  chipOn: { backgroundColor: night.greenTint, borderColor: night.green },
  chipText: { color: night.text, fontSize: 14, fontWeight: '600' },
  chipTextOn: { color: night.green },
  list: { paddingHorizontal: 14, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderColor: night.line },
  rank: { minWidth: 20, color: night.textMuted, fontSize: 14, fontWeight: '700' },
  rowName: { flex: 1, color: night.text, fontSize: 16, fontWeight: '600' },
  me: { color: night.green },
  value: { color: night.text, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
}));
