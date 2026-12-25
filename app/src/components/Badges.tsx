import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BADGE_EMOJI, HERO_BADGES, isHero, MATCH_BADGES, SHAME_BADGES, type FunVotes, type MatchBadge } from '@/domain/awards';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { GlassCard } from './Night';

type Ratee = { id: string; name: string };

/** Rozet oyları: rozete dokununca oyuncular açılır, aynı oyuncuya tekrar dokunmak oyu geri alır. */
export function BadgePicker({ ratees, votes, onChange }: { ratees: Ratee[]; votes: FunVotes; onChange: (v: FunVotes) => void }) {
  const { night } = useTheme();
  const styles = useStyles();
  const [openBadge, setOpenBadge] = useState<MatchBadge | null>(null);
  const row = (b: MatchBadge) => {
    const chosen = ratees.find((r) => r.id === votes[b]);
    const open = openBadge === b;
    return (
      <View key={b} style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr.badges.name[b]}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpenBadge(open ? null : b)}
          style={styles.rowHead}>
          <Text style={styles.emoji}>{BADGE_EMOJI[b]}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>{tr.badges.name[b]}</Text>
            <Text style={styles.desc}>{tr.badges.desc[b]}</Text>
          </View>
          {chosen ? (
            <Text style={[styles.chosen, { color: isHero(b) ? night.gold : night.danger }]} numberOfLines={1}>{chosen.name}</Text>
          ) : null}
        </Pressable>
        {open ? (
          <View style={styles.chips}>
            {ratees.map((r) => {
              const on = votes[b] === r.id;
              return (
                <Pressable
                  key={r.id}
                  accessibilityLabel={tr.badges.pick(tr.badges.name[b], r.name)}
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    const { [b]: _, ...rest } = votes;
                    onChange(on ? rest : { ...rest, [b]: r.id });
                    if (!on) setOpenBadge(null);
                  }}
                  style={[styles.chip, on && { backgroundColor: night.green }]}>
                  <Text style={[styles.chipText, on && { color: night.bg, fontWeight: '700' }]}>{r.name}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  };
  return (
    <GlassCard style={{ gap: 4 }}>
      <Text style={styles.title}>{tr.badges.title}</Text>
      <Text style={styles.desc}>{tr.badges.hint}</Text>
      <Text style={[styles.group, { color: night.gold }]}>{tr.badges.hero}</Text>
      {HERO_BADGES.map(row)}
      <Text style={[styles.group, { color: night.danger }]}>{tr.badges.shame}</Text>
      {SHAME_BADGES.map(row)}
    </GlassCard>
  );
}

/** Oyuncu kartının altındaki koleksiyon: kazanılanlar renkli ve kaç kez alındığıyla, diğerleri soluk. */
export function BadgeCollection({ counts }: { counts: Partial<Record<MatchBadge, number>> }) {
  const { night } = useTheme();
  const styles = useStyles();
  const sorted = [...MATCH_BADGES].sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));
  return (
    <GlassCard style={{ gap: 12 }}>
      <View style={styles.collectionHead}>
        <Text style={styles.title}>{tr.badges.collection}</Text>
        <Text style={styles.desc}>{tr.badges.collected(MATCH_BADGES.filter((b) => counts[b]).length, MATCH_BADGES.length)}</Text>
      </View>
      <View style={styles.grid}>
        {sorted.map((b) => {
          const n = counts[b] ?? 0;
          const tone = isHero(b) ? { color: night.gold, tint: night.goldTint } : { color: night.danger, tint: night.orangeTint };
          return (
            <View key={b} testID={n ? 'badge-won' : 'badge-locked'} style={[styles.tile, n ? { backgroundColor: tone.tint, borderColor: tone.color } : null]}>
              <Text style={[styles.tileEmoji, !n && { opacity: 0.35 }]}>{BADGE_EMOJI[b]}</Text>
              <Text style={[styles.tileName, { color: n ? night.text : night.textMuted }]} numberOfLines={3}>{tr.badges.name[b]}</Text>
              {n ? <Text style={[styles.tileCount, { color: tone.color }]}>{tr.badges.times(n)}</Text> : null}
            </View>
          );
        })}
      </View>
    </GlassCard>
  );
}

const useStyles = makeStyles((night) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  desc: { color: night.textMuted, fontSize: 13, lineHeight: 18 },
  group: { fontSize: 13, fontWeight: '700', marginTop: 12 },
  row: { borderBottomWidth: 1, borderColor: night.line },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  emoji: { fontSize: 22, width: 28, textAlign: 'center' },
  name: { color: night.text, fontSize: 15, fontWeight: '600' },
  chosen: { fontSize: 14, fontWeight: '700', maxWidth: 110 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 },
  chip: { borderRadius: radius.pill, backgroundColor: night.fill, paddingHorizontal: 14, paddingVertical: 10 },
  chipText: { color: night.textSecondary, fontSize: 14, fontWeight: '600' },
  collectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '31%', flexGrow: 1, minHeight: 104, borderRadius: radius.control, borderWidth: 1, borderColor: night.line, padding: 8, alignItems: 'center', gap: 4 },
  tileEmoji: { fontSize: 26 },
  tileName: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  tileCount: { fontSize: 13, fontWeight: '800' },
}));
