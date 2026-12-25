import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ATTRS, effective, overall, shownOverall, tier, type Attr, type CardValues, type FormSwing, type Tier } from '@/domain/cards';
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
  form?: FormSwing | null;
};

const score = (n: number) => n.toFixed(1).replace('.', ',');

/** Çatlak çizgileri: kartın üst kenarından inen kırık parçalar [x %, y px, uzunluk, açı]. */
const CRACKS: [number, number, number, number][] = [
  [62, 0, 46, 68], [66.5, 43, 34, 122], [61, 72, 52, 58], [69, 116, 40, 104], [66, 155, 58, 72],
  [66.5, 43, 40, 24], [77, 59, 30, 62], [61, 72, 38, 158], [51, 86, 26, 112], [69, 116, 44, 12], [66, 155, 34, 148],
];

function Cracks() {
  const { night } = useTheme();
  return (
    <View testID="card-cracks" pointerEvents="none" style={StyleSheet.absoluteFill}>
      {CRACKS.map(([x, y, len, deg], i) => (
        <View
          key={i}
          style={{
            position: 'absolute', left: `${x}%`, top: y, width: len, height: i < 5 ? 2.5 : 1.5, borderRadius: 1,
            backgroundColor: night.danger, opacity: i < 5 ? 0.75 : 0.5, transformOrigin: 'left center', transform: [{ rotate: `${deg}deg` }],
          }}
        />
      ))}
    </View>
  );
}

export function PlayerCard({ name, id, position, base, drops, reasons, status, windowMatches, nickname, shirtNumber, photoUrl, form }: PlayerCardProps) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const eff = effective(base, drops);
  const before = overall(eff);
  const o = shownOverall(before, form);
  const c = TIER_COLORS[tier(o)];
  const crashed = form?.kind === 'crash';
  const swingColor = crashed ? night.danger : night.green;
  return (
    <View style={[styles.card, { borderColor: form ? swingColor : c.edge, backgroundColor: c.tint }]}>
      {crashed ? <Cracks /> : null}
      <View style={styles.top}>
        <View>
          <View style={styles.overallRow} accessible={crashed} accessibilityLabel={crashed ? tr.cards.crashA11y(before, o) : undefined}>
            <Text testID="card-overall" style={[styles.overall, { color: c.edge }]}>{o}</Text>
            {form ? <Text testID="card-swing" style={[styles.arrow, { color: swingColor }]}>{crashed ? '▼' : '▲'}</Text> : null}
            {crashed ? <Text style={styles.before}>{before}</Text> : null}
          </View>
          <Text style={styles.position}>{tr.profile.positions[position]}</Text>
        </View>
        <View style={[styles.badge, status === 'locked' ? styles.badgeLocked : styles.badgeTemp]}>
          <Text style={[styles.badgeText, { color: status === 'locked' ? night.green : night.orange }]}>
            {status === 'locked' ? tr.cards.locked : tr.cards.provisional(Math.min(3, windowMatches))}
          </Text>
        </View>
      </View>
      {form ? (
        <View style={[styles.swing, { backgroundColor: night.bg, borderColor: swingColor }]}>
          <Text style={[styles.swingTitle, { color: swingColor }]}>{tr.cards[form.kind]}</Text>
          <Text style={styles.swingText}>{tr.cards.swing(score(form.last), score(form.usual))}</Text>
        </View>
      ) : null}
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
export function OverallBadge({ value: base, form }: { value: number; form?: FormSwing | null }) {
  const value = shownOverall(base, form);
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const c = TIER_COLORS[tier(value)];
  return (
    <View style={[styles.mini, { borderColor: c.edge, backgroundColor: c.tint }]}>
      <Text style={[styles.miniText, { color: c.edge }]}>
        {value}
        {form ? <Text style={{ color: form.kind === 'crash' ? night.danger : night.green }}>{form.kind === 'crash' ? ' ▼' : ' ▲'}</Text> : null}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  card: { borderRadius: radius.card, borderWidth: 1.5, padding: 20, gap: 16, overflow: 'hidden' },
  overallRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { fontSize: 24, fontWeight: '800' },
  before: { color: night.textMuted, fontSize: 22, fontWeight: '700', textDecorationLine: 'line-through' },
  swing: { borderWidth: 1, borderRadius: radius.control, paddingVertical: 8, paddingHorizontal: 12, gap: 2 },
  swingTitle: { fontSize: 15, fontWeight: '800' },
  swingText: { color: night.textSecondary, fontSize: 13 },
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
