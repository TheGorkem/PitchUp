import { forwardRef, type ComponentRef } from 'react';
import { Text, View } from 'react-native';
import { BADGE_EMOJI } from '@/domain/awards';
import type { Expose } from '@/domain/expose';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

type Props = { expose: Expose; venue: string; when: string; scoreA: number; scoreB: number };

const MAX_BADGES = 5;

/** Paylaşılacak ifşa görseli: günün rezili, kurtarıcısı, rozetler ve mahkeme kararı (9:16). */
export const ExposeShareCard = forwardRef<ComponentRef<typeof View>, Props>(function ExposeShareCard({ expose, venue, when, scoreA, scoreB }, ref) {
  const styles = useStyles();
  return (
    <View ref={ref} collapsable={false} style={styles.card} testID="expose-card">
      <View style={{ gap: 8 }}>
        <Text style={styles.kicker}>{tr.share.exposeKicker}</Text>
        <Text style={styles.opener}>{expose.opener}</Text>
        <Text style={styles.meta} numberOfLines={1}>{`${when} · ${venue}`}</Text>
        <Text style={styles.meta}>{`${tr.teams.teamName.A} ${scoreA}–${scoreB} ${tr.teams.teamName.B}`}</Text>
      </View>
      {expose.villain ? (
        <View style={styles.villain}>
          <Text style={styles.villainLabel}>{tr.share.villain}</Text>
          <Text style={styles.villainName} numberOfLines={2} adjustsFontSizeToFit>{expose.villain}</Text>
        </View>
      ) : null}
      {expose.hero ? (
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>{tr.share.hero}</Text>
          <Text style={styles.heroName} numberOfLines={2}>{expose.hero}</Text>
        </View>
      ) : null}
      <View style={{ gap: 9 }}>
        {expose.badges.slice(0, MAX_BADGES).map((b) => (
          <View key={b.badge} style={styles.badge}>
            <Text style={styles.emoji}>{BADGE_EMOJI[b.badge]}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.badgeWho} numberOfLines={1}>{b.names}</Text>
              <Text style={styles.badgeName} numberOfLines={1}>{tr.badges.name[b.badge]}</Text>
            </View>
          </View>
        ))}
        {expose.guilty ? <Text style={styles.guilty} numberOfLines={2}>{`⚖️ ${tr.share.guilty(expose.guilty)}`}</Text> : null}
      </View>
      <Text style={styles.brand}>{tr.share.brand}</Text>
    </View>
  );
});

const useStyles = makeStyles((night) => ({
  card: { width: 360, aspectRatio: 9 / 16, backgroundColor: night.bg, padding: 22, justifyContent: 'space-between' },
  kicker: { color: night.danger, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
  opener: { color: night.text, fontSize: 25, lineHeight: 30, fontWeight: '900' },
  meta: { color: night.textMuted, fontSize: 12 },
  villain: { backgroundColor: '#B93A2A', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 18, transform: [{ rotate: '-2deg' }] },
  villainLabel: { color: '#FFE3DE', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  villainName: { color: '#fff', fontSize: 38, fontWeight: '900' },
  hero: { backgroundColor: night.goldTint, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 18 },
  heroLabel: { color: night.gold, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  heroName: { color: night.text, fontSize: 25, fontWeight: '900' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emoji: { fontSize: 22, width: 28, textAlign: 'center' },
  badgeWho: { color: night.text, fontSize: 15, fontWeight: '700' },
  badgeName: { color: night.textMuted, fontSize: 12 },
  guilty: { color: night.orange, fontSize: 14, fontWeight: '700' },
  brand: { color: night.textFaint, fontSize: 12, textAlign: 'center' },
}));
