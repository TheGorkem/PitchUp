import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { resolveMode, THEMES, type ModeSetting } from '@/domain/themes';
import { buildTheme, ThemeValueProvider } from '@/theme';

export const THEME_KEY = 'halisaha:theme:v1';
type Settings = { themeId: string; mode: ModeSetting };
type Ctx = Settings & { setThemeId: (id: string) => void; setMode: (m: ModeSetting) => void };

const DEFAULTS: Settings = { themeId: THEMES[0].id, mode: 'dark' };
const SettingsContext = createContext<Ctx>({ ...DEFAULTS, setThemeId: () => {}, setMode: () => {} });

/** Seçilen temayı ve açık/koyu/sistem modunu saklar, etkin temayı uygulamaya verir. */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((raw) => setSettings(raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULTS))
      .catch(() => setSettings(DEFAULTS));
  }, []);
  const update = (patch: Partial<Settings>) =>
    setSettings((prev) => {
      const next = { ...(prev ?? DEFAULTS), ...patch };
      AsyncStorage.setItem(THEME_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  const s = settings ?? DEFAULTS;
  const sys = system === 'light' || system === 'dark' ? system : null;
  const theme = useMemo(() => buildTheme(s.themeId, resolveMode(s.mode, sys)), [s.themeId, s.mode, sys]);
  const ctx = useMemo<Ctx>(() => ({ ...s, setThemeId: (themeId) => update({ themeId }), setMode: (mode) => update({ mode }) }), [s]);
  // Kayıtlı tema okunana kadar bir an boş ekran: yanlış temada yanıp sönmesin.
  if (!settings) return null;
  return (
    <SettingsContext.Provider value={ctx}>
      <ThemeValueProvider value={theme}>{children}</ThemeValueProvider>
    </SettingsContext.Provider>
  );
}

export function useThemeSettings(): Ctx {
  return useContext(SettingsContext);
}
