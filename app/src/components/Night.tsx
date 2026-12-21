import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { initials, type Chip } from '@/domain/groupHub';
import { avatarColors, chipColors, glass, night, primaryGlow, radius } from '@/theme';

/** "Gece yeşili" temasının küçük yapı taşları. */

export function Avatar({ name, id, size = 40 }: { name: string; id?: string; size?: number }) {
  const c = avatarColors(id ?? name);
  return (
    <View style={[styles.avatar, { width: size, height: size, backgroundColor: c.bg }]}>
      <Text style={{ color: c.fg, fontWeight: '700', fontSize: size * 0.32 }}>{initials(name)}</Text>
    </View>
  );
}

export function StatusChip({ chip }: { chip: Chip }) {
  const c = chipColors[chip.tone];
  return (
    <View style={[styles.chip, { backgroundColor: c.bg }]}>
      <Text style={[styles.chipText, { color: c.fg }]}>{chip.label}</Text>
    </View>
  );
}

export function GlassCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[glass, styles.card, style]}>{children}</View>;
}

export function PrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.primary, primaryGlow, (pressed || disabled) && { opacity: 0.8 }, pressed && { transform: [{ scale: 0.98 }] }]}>
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

/** Yuvarlak "hap" seçici: Geliyorum/Gelmiyorum/Seyirci ve sekmeler için. */
export function PillSwitch<T extends string>({
  options,
  value,
  onChange,
  disabled,
  height = 52,
  strong = true,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  disabled?: boolean;
  height?: number;
  strong?: boolean;
}) {
  return (
    <View style={[glass, styles.pillTrack, { height }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            style={[styles.pill, on && (strong ? [styles.pillOnStrong, primaryGlow] : styles.pillOn)]}>
            <Text style={[styles.pillText, on && styles.pillTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  chip: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '600' },
  card: { borderRadius: radius.card, padding: 20 },
  primary: { height: 56, borderRadius: radius.pill, backgroundColor: night.greenSolid, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  pillTrack: { flexDirection: 'row', borderRadius: radius.pill, padding: 4, gap: 4 },
  pill: { flex: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pillOnStrong: { backgroundColor: night.greenSolid },
  pillOn: { backgroundColor: night.glassStrong },
  pillText: { color: night.textSecondary, fontSize: 15, fontWeight: '500' },
  pillTextOn: { color: '#fff', fontWeight: '600' },
});
