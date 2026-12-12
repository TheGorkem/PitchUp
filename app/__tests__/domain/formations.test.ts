import { defaultFormation, FORMATIONS, slotsFor } from '@/domain/formations';

test('takım boyuna göre hazır dizilişler', () => {
  expect(FORMATIONS[7]).toEqual(['2-3-1', '3-2-1', '2-2-2']);
  expect(FORMATIONS[5]).toEqual(['2-2', '1-2-1']);
  expect(FORMATIONS[6]).toEqual(['2-2-1', '3-1-1']);
  expect(FORMATIONS[8]).toEqual(['3-3-1', '2-3-2']);
});

test('defaultFormation listedeki ilk şablonu, olmayanda toplamı n-1 olanı verir', () => {
  expect(defaultFormation(7)).toBe('2-3-1');
  expect(defaultFormation(11)).toBe('4-4-2');
  for (const n of [4, 9, 10, 11]) {
    const sum = defaultFormation(n).split('-').reduce((s, x) => s + Number(x), 0);
    expect(sum).toBe(n - 1);
  }
});

test('slotsFor kaleci ile başlar ve oyuncu sayısı kadar yer üretir', () => {
  const slots = slotsFor('2-3-1');
  expect(slots).toHaveLength(7);
  expect(slots[0]).toMatchObject({ id: 'gk', position: 'gk' });
  expect(new Set(slots.map((s) => s.id)).size).toBe(7);
  for (const s of slots) {
    expect(s.x).toBeGreaterThanOrEqual(0);
    expect(s.x).toBeLessThanOrEqual(1);
    expect(s.y).toBeGreaterThanOrEqual(0);
    expect(s.y).toBeLessThanOrEqual(1);
  }
  expect(slots.filter((s) => s.position === 'def')).toHaveLength(2);
  expect(slots.filter((s) => s.position === 'fwd')).toHaveLength(1);
});
