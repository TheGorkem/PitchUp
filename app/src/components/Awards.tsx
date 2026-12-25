import { StyleSheet, Text, View } from 'react-native';
import type { Award } from '@/domain/awards';
import { tr } from '@/i18n/tr';
import { night, radius } from '@/theme';
import { GlassCard } from './Night';

const ORDER: Award['category'][] = ['mvp', 'surpriz', 'balon', 'ayaksiz'];
const COLORS: Record<Award['category'], string> = { mvp: night.gold, surpriz: night.green, balon: '#7cc4ff', ayaksiz: night.danger };

/** Maç sonu ödülleri: her kategorinin birincisi (eşitlikte hepsi) ve oy sayısı. */
export function Awards({ awards, nameOf }: { awards: Award[]; nameOf: (participantId: string) => string }) {
  if (!awards.length) return null;
  const rows = ORDER.map((cat) => ({ cat, winners: awards.filter((a) => a.category === cat) })).filter((r) => r.winners.length);
  return (
    <GlassCard style={{ gap: 10 }}>
      <Text style={styles.title}>{tr.awards.title}</Text>
      {rows.map(({ cat, winners }) => (
        <View key={cat} style={[styles.row, { borderColor: COLORS[cat] }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.cat, { color: COLORS[cat] }]}>{tr.awards.cat[cat]}</Text>
            <Text style={styles.name}>{winners.map((w) => nameOf(w.nominee_participant_id)).join(', ')}</Text>
          </View>
          <Text style={styles.votes}>{tr.awards.votes(winners[0].votes)}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 3, borderRadius: radius.control, backgroundColor: 'rgba(255,255,255,0.05)', padding: 12 },
  cat: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  name: { color: night.text, fontSize: 16, fontWeight: '700' },
  votes: { color: night.textMuted, fontSize: 13, fontWeight: '600' },
});
