import { Text, View } from 'react-native';
import { BADGE_EMOJI, isHero, MATCH_BADGES, type Award, type FunCategory } from '@/domain/awards';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { GlassCard } from './Night';

type Cat = FunCategory | 'mvp';
const ORDER: Cat[] = ['mvp', 'kurtarici', 'rezil', 'surpriz', 'balon', 'ayaksiz'];

/** Maç sonu ödülleri: her kategorinin birincisi (eşitlikte hepsi) ve oy sayısı, altında kazanılan rozetler. */
export function Awards({ awards, nameOf }: { awards: Award[]; nameOf: (participantId: string | null) => string }) {
  const { night } = useTheme();
  const styles = useStyles();
  const COLORS: Record<Cat, string> = {
    mvp: night.gold, kurtarici: night.green, rezil: night.danger, surpriz: night.green, balon: '#4F9BE0', ayaksiz: night.danger,
  };
  if (!awards.length) return null;
  const winnersOf = (c: Award['category']) => awards.filter((a) => a.category === c);
  const names = (w: Award[]) => w.map((x) => nameOf(x.nominee_participant_id)).join(', ');
  const rows = ORDER.map((cat) => ({ cat, winners: winnersOf(cat) })).filter((r) => r.winners.length);
  const badges = MATCH_BADGES.map((badge) => ({ badge, winners: winnersOf(badge) })).filter((r) => r.winners.length);
  return (
    <GlassCard style={{ gap: 10 }}>
      <Text style={styles.title}>{tr.awards.title}</Text>
      {rows.map(({ cat, winners }) => (
        <View key={cat} style={[styles.row, { borderColor: COLORS[cat] }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.cat, { color: COLORS[cat] }]}>{tr.awards.cat[cat]}</Text>
            <Text style={styles.name}>{names(winners)}</Text>
          </View>
          <Text style={styles.votes}>{tr.awards.votes(winners[0].votes)}</Text>
        </View>
      ))}
      {badges.length ? <Text style={styles.title}>{tr.badges.earned}</Text> : null}
      {badges.map(({ badge, winners }) => (
        <View key={badge} style={styles.badge}>
          <Text style={styles.emoji}>{BADGE_EMOJI[badge]}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>{names(winners)}</Text>
            <Text style={[styles.badgeName, { color: isHero(badge) ? night.gold : night.danger }]}>{tr.badges.name[badge]}</Text>
          </View>
          <Text style={styles.votes}>{tr.awards.votes(winners[0].votes)}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

const useStyles = makeStyles((night) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 3, borderRadius: radius.control, backgroundColor: night.fill, padding: 12 },
  cat: { fontSize: 13, fontWeight: '700' },
  name: { color: night.text, fontSize: 16, fontWeight: '700' },
  votes: { color: night.textMuted, fontSize: 13, fontWeight: '600' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  badgeName: { fontSize: 13, fontWeight: '600' },
  emoji: { fontSize: 24, width: 30, textAlign: 'center' },
}));
