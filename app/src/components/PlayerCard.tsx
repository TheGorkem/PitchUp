import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ATTRS, effective, overall, tier, type Attr, type CardValues, type Tier } from '@/domain/cards';
import type { Position } from '@/domain/types';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { Avatar } from './Night';

/** Uygulamanın kendi oyuncu kartı: genel puan, mevki ve 6 özellik. Kenar rengi seviyeyi gösterir. */
export const TIER_COLORS: Record<Tier, { edge: string; tint: string }> = {
  bronze: { edge: '#C98B5A', tint: 'rgba(201,139,90,0.14)' },
  silver: { edge: '#C9D3D0', tint: 'rgba(201,211,208,0.12)' },
  gold: { edge: '#E8C547', tint: 'rgba(244,211,94,0.14)' },
};

export type PlayerCardProps = {
  name: string;
  id: string;
  position: Position;
  base: CardValues;
  drops: CardValues;
  reasons: Partial<Record<Attr, string>>;
  status: 'provisional' | 'locked';
  windowMatches: number;
  nickname?: string | null;
  shirtNumber?: number | null;
  photoUrl?: string | null;
};

export function PlayerCard({ name, id, position, base, drops, reasons, status, windowMatches, nickname, shirtNumber, photoUrl }: PlayerCardProps) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const eff = effective(base, drops);
  const o = overall(eff);
  const c = TIER_COLORS[tier(o)];
  return (
    <View style={[styles.card, { borderColor: c.edge, backgroundColor: c.tint }]}>
      <View style={styles.top}>
        <View>
          <Text testID="card-overall" style={[styles.overall, { color: c.edge }]}>{o}</Text>
          <Text style={styles.position}>{tr.profile.positions[position]}</Text>
        </View>
        <View style={[styles.badge, status === 'locked' ? styles.badgeLocked : styles.badgeTemp]}>
          <Text style={[styles.badgeText, { color: status === 'locked' ? night.green : night.orange }]}>
            {status === 'locked' ? tr.cards.locked : tr.cards.provisional(Math.min(3, windowMatches))}
          </Text>
        </View>
      </View>
      <View style={styles.who}>
        <View>
          <Avatar name={name} id={id} size={64} photoUrl={photoUrl} />
          {shirtNumber ? (
            <View style={[styles.number, { backgroundColor: c.edge }]}>
              <Text style={styles.numberText}>{String(shirtNumber)}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          {nickname ? <Text style={styles.nickname} numberOfLines={1}>{`"${nickname}"`}</Text> : null}
        </View>
      </View>
      <View style={styles.grid}>
        {ATTRS.map((a) => (
          <View key={a} style={styles.attr}>
            <Text testID={`attr-${a}`} style={styles.attrValue}>{eff[a]}</Text>
            <Text style={styles.attrLabel}>{tr.cards.short[a]}</Text>
            <View style={styles.bar}>
              <View style={[styles.barFill, { width: `${eff[a]}%`, backgroundColor: c.edge }]} />
            </View>
            {drops[a] > 0 ? (
              <Pressable hitSlop={8} accessibilityRole="button" onPress={() => Alert.alert(tr.cards.dropTitle, reasons[a] ?? '')}>
                <Text style={styles.drop}>{`−${drops[a]}`}</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Listelerde kullanılan küçük genel puan rozeti. */
export function OverallBadge({ value }: { value: number }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const c = TIER_COLORS[tier(value)];
  return (
    <View style={[styles.mini, { borderColor: c.edge, backgroundColor: c.tint }]}>
      <Text style={[styles.miniText, { color: c.edge }]}>{value}</Text>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  card: { borderRadius: radius.card, borderWidth: 1.5, padding: 20, gap: 16 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  overall: { fontSize: 48, fontWeight: '800', lineHeight: 52, fontVariant: ['tabular-nums'] },
  position: { color: night.textSecondary, fontSize: 14, fontWeight: '600' },
  badge: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  badgeLocked: { backgroundColor: night.greenTint },
  badgeTemp: { backgroundColor: night.orangeTint },
  badgeText: { fontSize: 12, fontWeight: '700' },
  who: { alignItems: 'center', gap: 8 },
  name: { color: night.text, fontSize: 22, fontWeight: '700' },
  nickname: { color: night.textSecondary, fontSize: 14, fontStyle: 'italic' },
  number: { position: 'absolute', right: -6, bottom: -4, minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: night.bg },
  numberText: { color: '#0F1513', fontSize: 13, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  attr: { width: '50%', paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  attrValue: { color: night.text, fontSize: 20, fontWeight: '800', width: 30, fontVariant: ['tabular-nums'] },
  attrLabel: { color: night.textMuted, fontSize: 12, fontWeight: '700', width: 30 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: night.fill, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
  drop: { color: night.danger, fontSize: 12, fontWeight: '800' },
  mini: { minWidth: 34, height: 26, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  miniText: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
}));
