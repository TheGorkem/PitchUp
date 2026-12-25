import { buildExpose, countSuffix } from '@/domain/expose';
import type { Award } from '@/domain/awards';

const nameOf = (id: string | null) => (id === null ? 'Direk' : ({ a: 'Ahmet', b: 'Berk', c: 'Can' } as Record<string, string>)[id]);
const base = { playerCount: 10, startsAt: '2026-12-25T18:00:00Z', guilty: [] as string[], nameOf, now: new Date('2026-12-25T20:30:00Z') };
const w = (category: Award['category'], id: string | null): Award => ({ category, nominee_participant_id: id, votes: 2 });

test('sayı ekleri', () => {
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 20].map(countSuffix)).toEqual(
    ["1'i", "2'si", "3'ü", "4'ü", "5'i", "6'sı", "7'si", "8'i", "9'u", "10'u", "14'ü", "20'si"]);
});

test('ifşa: hayalet, rezil, kurtarıcı direk, rozetler ve mahkûm', () => {
  const e = buildExpose({ ...base, awards: [w('hayalet', 'a'), w('oksijen', 'a'), w('rezil', 'a'), w('kurtarici', null), w('direk', 'b'), w('direk', 'c')], guilty: ['Can', 'Can'] })!;
  expect(e.opener).toBe("Bugün sahada 10 kişiydik, 1'i hayaletti.");
  expect(e).toMatchObject({ villain: 'Ahmet', hero: 'Direk', guilty: 'Can' });
  expect(e.badges).toContainEqual({ badge: 'direk', names: 'Berk, Can' });
});

test('gün: Türkiye saatine göre dün / o gün; hayalet yoksa söyler', () => {
  const awards = [w('rezil', 'a')];
  // 21:30Z = ertesi gün 00:30 (İstanbul)
  expect(buildExpose({ ...base, awards, now: new Date('2026-12-25T21:30:00Z') })!.opener).toBe('Dün sahada 10 kişiydik, hayalet çıkmadı.');
  expect(buildExpose({ ...base, awards, now: new Date('2026-12-30T12:00:00Z') })!.opener).toMatch(/^O gün/);
});

test('en çok oy alan rozet önce', () => {
  const e = buildExpose({ ...base, awards: [w('direk', 'a'), { ...w('wifi', 'b'), votes: 5 }] })!;
  expect(e.badges.map((b) => b.badge)).toEqual(['wifi', 'direk']);
});

test('paylaşacak bir şey yoksa null', () => {
  expect(buildExpose({ ...base, awards: [w('mvp', 'a')] })).toBeNull();
});
