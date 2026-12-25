import { Pressable, Text, View } from 'react-native';
import { THEMES, type ModeSetting } from '@/domain/themes';
import { useThemeSettings } from '@/hooks/useAppTheme';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { GlassCard, PillSwitch } from './Night';

/** Ayarlar: tema rengi ve açık/koyu/sistem modu. Her tema kendi açık ve koyu halinin örneğini gösterir. */
export function ThemePicker() {
  const { themeId, mode, setThemeId, setMode } = useThemeSettings();
  const { night } = useTheme();
  const styles = useStyles();
  return (
    <GlassCard style={{ gap: 14 }}>
      <View style={{ gap: 2 }}>
        <Text style={styles.title}>{tr.theme.title}</Text>
        <Text style={styles.muted}>{tr.theme.hint}</Text>
      </View>
      <View style={styles.grid}>
        {THEMES.map((t) => {
          const on = t.id === themeId;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityLabel={tr.theme.pick(t.name)}
              accessibilityState={{ selected: on }}
              onPress={() => setThemeId(t.id)}
              style={[styles.swatch, on && { borderColor: night.green }]}>
              <View style={styles.halves}>
                <View style={[styles.half, { backgroundColor: t.dark.bg }]}>
                  <View style={[styles.dot, { backgroundColor: t.dark.green }]} />
                </View>
                <View style={[styles.half, { backgroundColor: t.light.bg }]}>
                  <View style={[styles.dot, { backgroundColor: t.light.greenSolid }]} />
                </View>
              </View>
              <Text style={[styles.name, on && { color: night.green }]} numberOfLines={1}>{t.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <PillSwitch<ModeSetting>
        value={mode}
        onChange={setMode}
        height={44}
        options={[
          { value: 'system', label: tr.theme.mode.system },
          { value: 'light', label: tr.theme.mode.light },
          { value: 'dark', label: tr.theme.mode.dark },
        ]}
      />
    </GlassCard>
  );
}

const useStyles = makeStyles((night) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: '31%', borderRadius: radius.control, borderWidth: 2, borderColor: 'transparent', padding: 6, gap: 6, backgroundColor: night.glassStrong },
  halves: { flexDirection: 'row', height: 44, borderRadius: 12, overflow: 'hidden' },
  half: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 14, height: 14, borderRadius: 7 },
  name: { color: night.textSecondary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
}));
