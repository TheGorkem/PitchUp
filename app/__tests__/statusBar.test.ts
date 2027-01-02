import { buildTheme } from '@/theme';
import { THEMES } from '@/domain/themes';

test('ekran ayarları durum çubuğuna dokunmaz; iOS bunu Info.plist ayarı olmadan hata sayar', () => {
  for (const t of THEMES)
    for (const mode of ['dark', 'light'] as const)
      expect(Object.keys(buildTheme(t.id, mode).stackOptions).filter((k) => k.startsWith('statusBar'))).toEqual([]);
});
