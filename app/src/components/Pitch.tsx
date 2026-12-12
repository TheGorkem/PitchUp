import { Pressable, StyleSheet, Text, View } from 'react-native';
import { slotsFor, type FormationKey } from '@/domain/formations';

export type PitchPlayer = { id: string; name: string; slot: string | null };

type Props = {
  formation: FormationKey;
  players: PitchPlayer[];
  color: string;
  onSlotPress?: (slotId: string) => void;
  testID?: string;
};

/** Bir takımın yarı sahası: kale altta, oyuncular diziliş yerlerinde. */
export function Pitch({ formation, players, color, onSlotPress, testID }: Props) {
  const slots = slotsFor(formation);
  return (
    <View style={styles.pitch} testID={testID}>
      <View style={styles.goal} />
      {slots.map((s) => {
        const p = players.find((x) => x.slot === s.id);
        return (
          <Pressable
            key={s.id}
            disabled={!onSlotPress}
            onPress={() => onSlotPress?.(s.id)}
            accessibilityLabel={`slot-${s.id}`}
            style={[styles.slot, { left: `${s.x * 100}%`, top: `${s.y * 100}%`, borderColor: color }, p && { backgroundColor: color }]}>
            <Text numberOfLines={1} style={[styles.slotText, p && styles.slotTextOn]}>
              {p ? p.name : s.position === 'gk' ? 'K' : '+'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pitch: { height: 260, backgroundColor: '#2e7d32', borderRadius: 8, overflow: 'hidden' },
  goal: { position: 'absolute', bottom: 0, left: '35%', width: '30%', height: 16, borderWidth: 2, borderBottomWidth: 0, borderColor: '#fff' },
  slot: {
    position: 'absolute', width: 72, marginLeft: -36, marginTop: -14, height: 28, borderRadius: 14, borderWidth: 2,
    backgroundColor: '#ffffffcc', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  slotText: { fontSize: 12 },
  slotTextOn: { color: '#fff', fontWeight: '600' },
});
