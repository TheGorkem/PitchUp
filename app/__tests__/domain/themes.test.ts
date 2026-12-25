import { contrast, paletteFor, resolveMode, THEMES } from '@/domain/themes';

test('en az 5 tema var ve her birinin açık ve koyu hali tanımlı', () => {
  expect(THEMES.length).toBeGreaterThanOrEqual(5);
  expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
  for (const t of THEMES) {
    expect(t.name.length).toBeGreaterThan(0);
    expect(paletteFor(t.id, 'dark').bg).not.toBe(paletteFor(t.id, 'light').bg);
  }
});

test.each(THEMES.flatMap((t) => (['dark', 'light'] as const).map((m) => [t.id, m] as const)))(
  '%s / %s okunabilir: yazı, soluk yazı ve vurgu zemine karşı yeterli kontrastta',
  (id, mode) => {
    const p = paletteFor(id, mode);
    expect(contrast(p.text, p.bg)).toBeGreaterThanOrEqual(7);
    expect(contrast(p.textSecondary, p.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.textMuted, p.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.green, p.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.danger, p.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast('#FFFFFF', p.greenSolid)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.text, p.bgRaised)).toBeGreaterThanOrEqual(7);
  },
);

test('bilinmeyen tema varsayılan temaya düşer', () => {
  expect(paletteFor('yok', 'dark')).toEqual(paletteFor(THEMES[0].id, 'dark'));
});

test('sistem modu cihazın ayarını izler, seçilen mod onu ezer', () => {
  expect(resolveMode('system', 'light')).toBe('light');
  expect(resolveMode('system', 'dark')).toBe('dark');
  expect(resolveMode('system', null)).toBe('dark');
  expect(resolveMode('light', 'dark')).toBe('light');
  expect(resolveMode('dark', 'light')).toBe('dark');
});

test('kontrast hesabı: siyah-beyaz 21', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
});
