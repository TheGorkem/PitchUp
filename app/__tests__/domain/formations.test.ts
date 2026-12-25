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

import { applyDrop, CUSTOM, customSlotId, nearestSlot, pitchSlots, slotPoint, toCustom, type Place } from '@/domain/formations';

describe('serbest diziliş', () => {
  test('customSlotId sahadaki yeri iki basamakla saklar ve kenarlardan taşırmaz', () => {
    expect(customSlotId(0.4237, 0.6312)).toBe('c:0.42:0.63');
    expect(customSlotId(-0.2, 1.4)).toBe('c:0.06:0.94');
  });

  test('slotPoint hazır ve serbest yerlerin koordinatını verir', () => {
    expect(slotPoint('2-3-1', 'gk')).toMatchObject({ x: 0.5, y: 0.92, position: 'gk' });
    expect(slotPoint('2-3-1', 'l2-0')).toMatchObject({ position: 'fwd' });
    expect(slotPoint(CUSTOM, 'c:0.30:0.20')).toMatchObject({ x: 0.3, y: 0.2, position: 'fwd' });
    expect(slotPoint(CUSTOM, 'c:0.70:0.65')).toMatchObject({ position: 'def' });
    expect(slotPoint(CUSTOM, 'gk')).toMatchObject({ position: 'gk' });
    expect(slotPoint('2-3-1', 'yok')).toBeNull();
    expect(slotPoint('2-3-1', null)).toBeNull();
  });

  test('serbest dizilişte saha yerleri: kaleci + oyuncuların kendi yerleri', () => {
    const slots = pitchSlots(CUSTOM, ['c:0.20:0.30', null, 'gk', 'c:0.80:0.60']);
    expect(slots.map((s) => s.id)).toEqual(['gk', 'c:0.20:0.30', 'c:0.80:0.60']);
    expect(pitchSlots('2-2', []).map((s) => s.id)).toEqual(['gk', 'l0-0', 'l0-1', 'l1-0', 'l1-1']);
  });

  test('nearestSlot bırakılan noktaya en yakın yeri seçer', () => {
    const slots = pitchSlots('2-3-1', []);
    expect(nearestSlot(slots, 0.5, 0.95)).toBe('gk');
    expect(nearestSlot(slots, 0.52, 0.2)).toBe('l2-0');
  });

  test('toCustom hazır dizilişteki yerleri olduğu gibi serbest yerlere çevirir, kaleci kalır', () => {
    expect(toCustom('2-2', { a: 'gk', b: 'l1-0', c: null })).toEqual({ a: 'gk', b: customSlotId(1 / 3, 0.18), c: null });
  });
});

describe('sürükle bırak', () => {
  const places: Record<string, Place> = {
    ali: { team: 'A', slot: 'gk' },
    can: { team: 'A', slot: 'l0-0' },
    ece: { team: 'B', slot: 'l0-0' },
    fat: { team: null, slot: null },
  };

  test('boş yere bırakılan oyuncu o takımın o yerine geçer', () => {
    const next = applyDrop(places, 'fat', { team: 'A', slot: 'l1-0' });
    expect(next.fat).toEqual({ team: 'A', slot: 'l1-0' });
    expect(next.can).toEqual(places.can);
  });

  test('aynı takımda dolu yere bırakılınca iki oyuncu yer değiştirir', () => {
    const next = applyDrop(places, 'can', { team: 'A', slot: 'gk' });
    expect(next.can).toEqual({ team: 'A', slot: 'gk' });
    expect(next.ali).toEqual({ team: 'A', slot: 'l0-0' });
  });

  test('diğer takımın dolu yerine bırakılınca oyuncular takım ve yer değiştirir', () => {
    const next = applyDrop(places, 'can', { team: 'B', slot: 'l0-0' });
    expect(next.can).toEqual({ team: 'B', slot: 'l0-0' });
    expect(next.ece).toEqual({ team: 'A', slot: 'l0-0' });
  });

  test('takımsız oyuncu dolu yere bırakılınca eski oyuncu takımda yersiz kalır', () => {
    const next = applyDrop(places, 'fat', { team: 'A', slot: 'gk' });
    expect(next.fat).toEqual({ team: 'A', slot: 'gk' });
    expect(next.ali).toEqual({ team: 'A', slot: null });
  });

  test('takımsızlara bırakılan oyuncu takımdan çıkar', () => {
    expect(applyDrop(places, 'can', { team: null, slot: null }).can).toEqual({ team: null, slot: null });
  });
});

import { resolveDrop } from '@/domain/formations';

describe('bırakılan nokta → takım ve yer', () => {
  const zones = {
    pitch: { A: { x: 20, y: 100, width: 300, height: 260 }, B: { x: 20, y: 600, width: 300, height: 260 } },
    team: { A: { x: 0, y: 40, width: 340, height: 420 }, B: { x: 0, y: 540, width: 340, height: 420 } },
    unassigned: { x: 0, y: 0, width: 340, height: 30 },
  };
  const f = { A: '2-3-1', B: CUSTOM };

  test('hazır dizilişte sahaya bırakılınca en yakın yere oturur', () => {
    expect(resolveDrop(zones, f, 20 + 150, 100 + 0.92 * 260)).toEqual({ team: 'A', slot: 'gk' });
  });

  test('serbest dizilişte bırakılan noktaya yerleşir, kale ağzı kaleci olur', () => {
    expect(resolveDrop(zones, f, 20 + 0.25 * 300, 600 + 0.4 * 260)).toEqual({ team: 'B', slot: 'c:0.25:0.40' });
    expect(resolveDrop(zones, f, 20 + 0.5 * 300, 600 + 0.95 * 260)).toEqual({ team: 'B', slot: 'gk' });
  });

  test('takım kartına ama saha dışına bırakılınca takıma yersiz girer', () => {
    expect(resolveDrop(zones, f, 30, 420)).toEqual({ team: 'A', slot: null });
  });

  test('takımsızlar alanı takımdan çıkarır, hiçbir yer değilse iptal', () => {
    expect(resolveDrop(zones, f, 100, 10)).toEqual({ team: null, slot: null });
    expect(resolveDrop(zones, f, 100, 500)).toBeUndefined();
  });
});
