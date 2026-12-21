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
  pitch: { height: 260, backgroundColor: '#17392A', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(91,227,166,0.15)' },
  goal: { position: 'absolute', bottom: 0, left: '35%', width: '30%', height: 16, borderWidth: 2, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,0.35)' },
  slot: {
    position: 'absolute', width: 72, marginLeft: -36, marginTop: -14, height: 28, borderRadius: 14, borderWidth: 2,
    backgroundColor: 'rgba(15,21,19,0.85)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  slotText: { fontSize: 12, color: '#EEF3F0' },
  slotTextOn: { color: '#0F1513', fontWeight: '700' },
});
