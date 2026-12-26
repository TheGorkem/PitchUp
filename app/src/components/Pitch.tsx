import { forwardRef, useRef, type ComponentRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { pitchSlots, type FormationKey } from '@/domain/formations';

export type PitchPlayer = { id: string; name: string; slot: string | null };

type Props = {
  formation: FormationKey;
  players: PitchPlayer[];
  color: string;
  onSlotPress?: (slotId: string) => void;
  /** Sahanın boş bir yerine dokunma; x ve y 0–1 aralığında. */
  onPitchPress?: (x: number, y: number) => void;
  /** Dokunarak seçilmiş oyuncu: rozeti beyaz çerçeveli görünür. */
  selectedId?: string | null;
  /** Takım kurarken oyuncu rozetini sürüklenebilir yapmak için sarar. */
  wrapToken?: (playerId: string, token: ReactNode) => ReactNode;
  /** Sürüklenmekte olan oyuncu: yerinde soluk görünür. */
  draggingId?: string | null;
  /** Kaptanların katılımcı id'leri: rozetlerinde kaptan bandı görünür. */
  captainIds?: (string | null)[];
  testID?: string;
};

/** Bir takımın yarı sahası: kale altta, oyuncular diziliş yerlerinde (serbest dizilişte bırakıldıkları yerde). */
export const Pitch = forwardRef<ComponentRef<typeof View>, Props>(function Pitch({ formation, players, color, onSlotPress, onPitchPress, selectedId, wrapToken, draggingId, captainIds, testID }, ref) {
  const slots = pitchSlots(formation, players.map((p) => p.slot));
  const size = useRef({ width: 1, height: 1 });
  return (
    <View ref={ref} style={styles.pitch} testID={testID} collapsable={false} onLayout={(e) => (size.current = e.nativeEvent.layout)}>
      <View style={styles.box} />
      <View style={styles.goal} />
      {onPitchPress ? (
        <Pressable
          testID={testID ? `${testID}-field` : undefined}
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={(e) => onPitchPress(e.nativeEvent.locationX / size.current.width, e.nativeEvent.locationY / size.current.height)}
        />
      ) : null}
      {slots.map((s) => {
        const p = players.find((x) => x.slot === s.id);
        const token = (
          <Pressable
            disabled={!onSlotPress}
            hitSlop={8}
            onPress={() => onSlotPress?.(s.id)}
            accessibilityLabel={`slot-${s.id}`}
            accessibilityState={{ selected: !!p && p.id === selectedId, disabled: !onSlotPress }}
            style={[styles.slot, { borderColor: color }, p && { backgroundColor: color }, p && p.id === selectedId && styles.selected, p && p.id === draggingId && styles.ghosted]}>
            <Text numberOfLines={1} style={[styles.slotText, p && styles.slotTextOn]}>
              {p ? p.name : s.position === 'gk' ? 'K' : '+'}
            </Text>
            {p && captainIds?.includes(p.id) ? <Text style={styles.armband}>C</Text> : null}
          </Pressable>
        );
        return (
          <View key={s.id} style={[styles.at, { left: `${s.x * 100}%`, top: `${s.y * 100}%` }]}>
            {p && wrapToken ? wrapToken(p.id, token) : token}
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  pitch: { height: 260, backgroundColor: '#17392A', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(91,227,166,0.15)' },
  box: { position: 'absolute', bottom: 0, left: '22%', width: '56%', height: 46, borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,0.12)' },
  goal: { position: 'absolute', bottom: 0, left: '35%', width: '30%', height: 16, borderWidth: 2, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,0.35)' },
  at: { position: 'absolute', width: 72, height: 28, marginLeft: -36, marginTop: -14 },
  slot: {
    width: 72, height: 28, borderRadius: 14, borderWidth: 2,
    backgroundColor: 'rgba(15,21,19,0.85)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  ghosted: { opacity: 0.3 },
  selected: { borderColor: '#fff', borderWidth: 3 },
  armband: {
    position: 'absolute', top: -7, right: -4, fontSize: 10, fontWeight: '800', color: '#0F1513', backgroundColor: '#F2C94C',
    borderRadius: 7, overflow: 'hidden', paddingHorizontal: 4,
  },
  slotText: { fontSize: 12, color: '#EEF3F0' },
  slotTextOn: { color: '#0F1513', fontWeight: '700' },
});
