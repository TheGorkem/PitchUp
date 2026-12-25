import { fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from 'react-native';
import { ThemePicker } from '@/components/ThemePicker';
import { AppThemeProvider, THEME_KEY } from '@/hooks/useAppTheme';
import { THEMES } from '@/domain/themes';
import { useTheme } from '@/theme';
import { tr } from '@/i18n/tr';

function Probe() {
  const t = useTheme();
  return <Text testID="probe">{`${t.id}:${t.mode}:${t.night.bg}`}</Text>;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('en az 5 tema seçeneği ve açık/koyu/sistem seçimi görünür', async () => {
  await render(<AppThemeProvider><ThemePicker /></AppThemeProvider>);
  expect(await screen.findByText(tr.theme.title)).toBeTruthy();
  for (const t of THEMES) expect(screen.getByLabelText(tr.theme.pick(t.name))).toBeTruthy();
  expect(screen.getByText(tr.theme.mode.light)).toBeTruthy();
  expect(screen.getByText(tr.theme.mode.dark)).toBeTruthy();
  expect(screen.getByText(tr.theme.mode.system)).toBeTruthy();
});

test('tema ve açık mod seçilince uygulamanın renkleri değişir ve seçim saklanır', async () => {
  await render(<AppThemeProvider><ThemePicker /><Probe /></AppThemeProvider>);
  await screen.findByText(tr.theme.title);
  await fireEvent.press(screen.getByLabelText(tr.theme.pick('Okyanus')));
  await fireEvent.press(screen.getByText(tr.theme.mode.light));
  const okyanus = THEMES.find((t) => t.id === 'okyanus')!;
  expect(screen.getByTestId('probe').props.children).toBe(`okyanus:light:${okyanus.light.bg}`);
  expect(JSON.parse((await AsyncStorage.getItem(THEME_KEY))!)).toEqual({ themeId: 'okyanus', mode: 'light' });
});

test('saklanan seçim açılışta geri gelir', async () => {
  await AsyncStorage.setItem(THEME_KEY, JSON.stringify({ themeId: 'lavanta', mode: 'dark' }));
  await render(<AppThemeProvider><Probe /></AppThemeProvider>);
  const lav = THEMES.find((t) => t.id === 'lavanta')!;
  expect((await screen.findByTestId('probe')).props.children).toBe(`lavanta:dark:${lav.dark.bg}`);
});
