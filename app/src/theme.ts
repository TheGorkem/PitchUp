import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import type { ChipTone } from '@/domain/groupHub';
import { paletteFor, THEMES, type Mode, type Palette } from '@/domain/themes';

export const radius = { card: 26, row: 22, pill: 999, control: 18 } as const;

export type Glass = { backgroundColor: string; borderWidth: number; borderColor: string };
export type Theme = {
  id: string;
  mode: Mode;
  /** Etkin tema renkleri. Adı ilk temadan kaldı. */
  night: Palette;
  /** Kartlarda kullanılan yüzey (koyuda buzlu cam, açıkta beyaz kart). */
  glass: Glass;
  /** Ana düğmenin parıltısı. */
  primaryGlow: { boxShadow: string };
  nightText: { color: string };
  chipColors: Record<ChipTone, { bg: string; fg: string }>;
  avatarColors: (key: string) => { bg: string; fg: string };
  stackOptions: {
    headerTintColor: string;
    headerTitleStyle: { color: string };
    headerLargeTitleStyle: { color: string };
    contentStyle: { backgroundColor: string };
    headerStyle: { backgroundColor: string };
    headerShadowVisible: false;
  };
};

/** İsimden sabit renk seçen avatar paleti: [koyu zemin, açık yazı]. Açık temada ters çevrilir. */
const AVATARS: [string, string][] = [
  ['#1D4D3A', '#7CEBB8'], ['#4D3320', '#F5B47A'], ['#1F3650', '#93C4F2'], ['#3A2A4D', '#C9A9EE'],
  ['#43401C', '#E9DC7A'], ['#4D2330', '#F29BB2'], ['#1C4447', '#7FDCE3'], ['#2E3B22', '#B9E38A'],
];

export function buildTheme(id: string, mode: Mode): Theme {
  const night = paletteFor(id, mode);
  const dark = mode === 'dark';
  return {
    id: THEMES.some((t) => t.id === id) ? id : THEMES[0].id,
    mode,
    night,
    glass: { backgroundColor: night.glass, borderWidth: 1, borderColor: night.glassBorder },
    primaryGlow: { boxShadow: dark ? `0px 10px 28px ${night.greenTint.replace(/[\d.]+\)$/, '0.35)')}` : '0px 6px 16px rgba(17,24,20,0.12)' },
    nightText: { color: night.text },
    chipColors: {
      green: { bg: night.greenTint, fg: night.green },
      orange: { bg: night.orangeTint, fg: night.orange },
      gold: { bg: night.goldTint, fg: night.gold },
      gray: { bg: night.glassStrong, fg: night.textSecondary },
    },
    avatarColors: (key: string) => {
      let h = 0;
      for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const [bg, fg] = AVATARS[h % AVATARS.length];
      return dark ? { bg, fg } : { bg: fg, fg: bg };
    },
    // Durum çubuğunu kök düzendeki <StatusBar> yönetir. Burada statusBarStyle verilirse iOS, Info.plist ayarı yüzünden hata ekranı açar.
    stackOptions: {
      headerTintColor: night.text,
      headerTitleStyle: { color: night.text },
      headerLargeTitleStyle: { color: night.text },
      contentStyle: { backgroundColor: night.bg },
      headerStyle: { backgroundColor: night.bg },
      headerShadowVisible: false,
    },
  };
}

export const DEFAULT_THEME = buildTheme(THEMES[0].id, 'dark');
const ThemeContext = createContext<Theme>(DEFAULT_THEME);

export function ThemeValueProvider({ value, children }: { value: Theme; children: ReactNode }) {
  return createElement(ThemeContext.Provider, { value }, children);
}

/** Etkin tema. Sağlayıcı yoksa (testlerde) varsayılan koyu "Gece yeşili". */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** Temaya bağlı stil kancası üretir: renkler değişince stiller yeniden kurulur. */
type StyleMap = Parameters<typeof StyleSheet.create>[0];
export function makeStyles<T extends StyleMap>(
  build: (night: Palette, glass: Glass, primaryGlow: Theme['primaryGlow']) => T & StyleMap,
): () => Readonly<T> {
  return function useStyles() {
    const t = useTheme();
    return useMemo(() => StyleSheet.create(build(t.night, t.glass, t.primaryGlow)), [t]);
  };
}
