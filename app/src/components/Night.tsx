import { useEffect, useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { initials, type Chip } from '@/domain/groupHub';
import { makeStyles, radius, useTheme } from '@/theme';

/** "Gece yeşili" temasının küçük yapı taşları. */

export function Avatar({ name, id, size = 40, photoUrl }: { name: string; id?: string; size?: number; photoUrl?: string | null }) {
  const { avatarColors } = useTheme();
  const styles = useStyles();
  const c = avatarColors(id ?? name);
  if (photoUrl) {
    return (
      <Image
        testID="avatar-photo"
        accessibilityLabel={name}
        source={{ uri: photoUrl }}
        style={[styles.avatar, { width: size, height: size, backgroundColor: c.bg }]}
      />
    );
  }
  return (
    <View style={[styles.avatar, { width: size, height: size, backgroundColor: c.bg }]}>
      <Text style={{ color: c.fg, fontWeight: '700', fontSize: size * 0.32 }}>{initials(name)}</Text>
    </View>
  );
}

export function StatusChip({ chip }: { chip: Chip }) {
  const { night, glass, primaryGlow, chipColors, avatarColors } = useTheme();
  const styles = useStyles();
  const c = chipColors[chip.tone];
  return (
    <View style={[styles.chip, { backgroundColor: c.bg }]}>
      <Text style={[styles.chipText, { color: c.fg }]}>{chip.label}</Text>
    </View>
  );
}

export function GlassCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { night, glass, primaryGlow, chipColors, avatarColors } = useTheme();
  const styles = useStyles();
  return <View style={[glass, styles.card, style]}>{children}</View>;
}

const SPRING = { damping: 18, stiffness: 260, mass: 0.6 };

/** Basınca yay gibi hafifçe küçülen dokunma alanı. */
export function PressScale({
  children,
  onPress,
  disabled,
  style,
  scaleTo = 0.97,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  accessibilityLabel?: string;
}) {
  const { night, glass, primaryGlow, chipColors, avatarColors } = useTheme();
  const styles = useStyles();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => (scale.value = withSpring(scaleTo, SPRING))}
      onPressOut={() => (scale.value = withSpring(1, SPRING))}>
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

export function PrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const { night, glass, primaryGlow, chipColors, avatarColors } = useTheme();
  const styles = useStyles();
  return (
    <PressScale onPress={onPress} disabled={disabled} style={[styles.primary, primaryGlow, disabled && { opacity: 0.6 }]}>
      <Text style={styles.primaryText}>{label}</Text>
    </PressScale>
  );
}

/** Listelerde sırayla aşağıdan süzülerek gelen öğe. */
export function FadeInItem({ index = 0, children }: { index?: number; children: ReactNode }) {
  const { night, glass, primaryGlow, chipColors, avatarColors } = useTheme();
  const styles = useStyles();
  return <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 55).springify().damping(18)}>{children}</Animated.View>;
}

/** Değer değişince yumuşakça dolan çubuk (0–1). */
export function ProgressBar({ value, color: colorProp, testID }: { value: number; color?: string; testID?: string }) {
  const { night } = useTheme();
  const color = colorProp ?? night.green;
  const styles = useStyles();
  const v = Math.max(0, Math.min(1, value));
  const [w, setW] = useState(0);
  const width = useSharedValue(0);
  useEffect(() => {
    width.value = withTiming(v * w, { duration: 650 });
  }, [v, w, width]);
  const anim = useAnimatedStyle(() => ({ width: width.value }));
  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={styles.track}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.fill, { backgroundColor: color, boxShadow: `0px 0px 12px ${color}99` }, anim]} />
    </View>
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
  const { night, glass, primaryGlow, chipColors, avatarColors } = useTheme();
  const styles = useStyles();
  const [w, setW] = useState(0);
  const idx = options.findIndex((o) => o.value === value);
  const seg = options.length ? (w - 8 - 4 * (options.length - 1)) / options.length : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    if (idx >= 0) x.value = withSpring(idx * (seg + 4), SPRING);
  }, [idx, seg, x]);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={[glass, styles.pillTrack, { height }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {idx >= 0 && seg > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, { width: seg }, strong ? [styles.pillOnStrong, primaryGlow] : styles.pillOn, indicator]}
        />
      ) : null}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            style={styles.pill}>
            <Text style={[styles.pillText, on && (strong ? styles.pillTextOn : styles.pillTextOnSoft)]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Topuzu kayan aç/kapa satırı; satırın tamamına dokunulabilir. */
export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { night, glass } = useTheme();
  const styles = useStyles();
  const on = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    on.value = withTiming(value ? 1 : 0, { duration: 180 });
  }, [value, on]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [night.line, night.greenSolid]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: on.value * 20 }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[glass, styles.toggleRow]}>
      <View style={styles.toggleTexts}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {hint ? <Text style={styles.toggleHint}>{hint}</Text> : null}
      </View>
      <Animated.View style={[styles.toggleTrack, track]}>
        <Animated.View style={[styles.toggleKnob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  avatar: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  chip: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '600' },
  card: { borderRadius: radius.card, padding: 20 },
  primary: { height: 56, borderRadius: radius.pill, backgroundColor: night.greenSolid, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  pillTrack: { flexDirection: 'row', borderRadius: radius.pill, padding: 4, gap: 4 },
  indicator: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: radius.pill },
  track: { height: 8, borderRadius: 4, backgroundColor: night.line, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.row, paddingHorizontal: 14, paddingVertical: 12 },
  toggleTexts: { flex: 1, gap: 2 },
  toggleLabel: { color: night.text, fontSize: 15, fontWeight: '600' },
  toggleHint: { color: night.textMuted, fontSize: 12 },
  toggleTrack: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  toggleKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', boxShadow: '0px 1px 3px rgba(0,0,0,0.3)' },
  pill: { flex: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pillOnStrong: { backgroundColor: night.greenSolid },
  pillOn: { backgroundColor: night.glassStrong },
  pillText: { color: night.textSecondary, fontSize: 15, fontWeight: '500' },
  pillTextOn: { color: '#fff', fontWeight: '600' },
  pillTextOnSoft: { color: night.text, fontWeight: '600' },
}));
