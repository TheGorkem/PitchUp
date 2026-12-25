import { endFromPickedTime } from '@/domain/matchTime';

const at = (iso: string) => new Date(iso);

test('gece yarısını geçen bitiş ertesi güne kayar', () => {
  // 22:00 başlangıç, 00:00 bitiş seçildi (Istanbul = UTC+3)
  const start = at('2026-12-18T19:00:00.000Z');
  const picked = at('2026-12-18T21:00:00.000Z'); // aynı gün 00:00 → başlangıçtan önce
  expect(endFromPickedTime(start, at('2026-12-17T21:00:00.000Z')).toISOString()).toBe('2026-12-18T21:00:00.000Z');
  expect(endFromPickedTime(start, picked).toISOString()).toBe('2026-12-18T21:00:00.000Z');
});

test('aynı gün içindeki bitiş başlangıç gününe yerleşir', () => {
  const start = at('2026-12-18T17:00:00.000Z');
  // seçicinin eski tarihte kalmış değeri: saat 21:00
  expect(endFromPickedTime(start, at('2026-12-10T18:00:00.000Z')).toISOString()).toBe('2026-12-18T18:00:00.000Z');
});
