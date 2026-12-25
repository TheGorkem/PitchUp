import { computeDrops, effective, overall, tier, type MatchLine, type CardValues } from '@/domain/cards';

const NOW = new Date('2026-12-23T12:00:00Z');
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000);
const line = (d: number, goals = 0, assists = 0, keyPasses = 0, rating: number | null = null): MatchLine =>
  ({ date: daysAgo(d), goals, assists, keyPasses, rating });
const base: CardValues = { pace: 80, stamina: 70, shooting: 85, finishing: 90, passing: 60, defending: 40 };

describe('overall ve tier', () => {
  it('6 özelliğin yuvarlanmış ortalaması', () => {
    expect(overall(base)).toBe(71); // 425 / 6 = 70,8
  });
  it('seviyeler 64/65 ve 79/80 sınırında değişir', () => {
    expect([tier(64), tier(65), tier(79), tier(80)]).toEqual(['bronze', 'silver', 'silver', 'gold']);
  });
});

describe('computeDrops', () => {
  it('spec örneği: maç başı gol 1,0 → 0,5 ise Bitiricilik −8, Şut −4, Kondisyon −4', () => {
    // normal: 90 günde 12 maç (30 günde 4), her maç 1 gol; son 30 gün 4 maç 2 gol
    const lines = [
      ...[35, 40, 45, 50, 55, 60, 70, 80, 90, 100, 110, 115].map((d) => line(d, 1)),
      line(5, 1), line(12, 1), line(19, 0), line(26, 0),
    ];
    const { drops } = computeDrops(lines, NOW);
    expect(drops).toEqual({ pace: 0, stamina: 4, shooting: 4, finishing: 8, passing: 0, defending: 0 });
  });

  it('normalde 3 maçtan az varsa kesinti yok', () => {
    const { drops } = computeDrops([line(40, 3), line(50, 3), line(5, 0)], NOW);
    expect(Object.values(drops).every((v) => v === 0)).toBe(true);
  });

  it('normal oranı 0 iken bölme yapmaz', () => {
    const lines = [line(40), line(50), line(60), line(5)];
    const { drops } = computeDrops(lines, NOW);
    expect(drops.finishing).toBe(0);
    expect(drops.passing).toBe(0);
  });

  it('son 30 günde maç yoksa sadece maç sayısı kuralı: Hız −8, Kondisyon −8', () => {
    const lines = [40, 50, 60, 70].map((d) => line(d, 2, 2));
    const { drops, reasons } = computeDrops(lines, NOW);
    expect(drops).toEqual({ pace: 8, stamina: 8, shooting: 0, finishing: 0, passing: 0, defending: 0 });
    expect(reasons.pace).toMatch(/maç/);
  });

  it('asist + kilit pas düşerse Pas düşer', () => {
    const lines = [...[40, 50, 60].map((d) => line(d, 0, 1, 1)), line(5, 0, 0, 0)];
    expect(computeDrops(lines, NOW).drops.passing).toBe(15);
  });

  it('maç puanı 1 puan düşerse Savunma −5, en fazla 15', () => {
    const one = [...[40, 50, 60].map((d) => line(d, 0, 0, 0, 7)), line(5, 0, 0, 0, 6)];
    expect(computeDrops(one, NOW).drops.defending).toBe(5);
    const four = [...[40, 50, 60].map((d) => line(d, 0, 0, 0, 8)), line(5, 0, 0, 0, 4)];
    expect(computeDrops(four, NOW).drops.defending).toBe(15);
  });

  it('bir özellikte toplam kesinti 15i geçmez (Kondisyon: gol + maç sayısı)', () => {
    const lines = [...[35, 40, 45, 50, 55, 60].map((d) => line(d, 2)), line(5, 0)];
    expect(computeDrops(lines, NOW).drops.stamina).toBeLessThanOrEqual(15);
    expect(computeDrops(lines, NOW).drops.stamina).toBeGreaterThan(8);
  });

  it('performans artınca kesinti yok (puan yükselmez)', () => {
    const lines = [...[40, 50, 60].map((d) => line(d, 1)), line(5, 3), line(10, 3), line(15, 3)];
    expect(Object.values(computeDrops(lines, NOW).drops).every((v) => v === 0)).toBe(true);
  });

  it('120 günden eski maçlar hesaba girmez', () => {
    const lines = [...[130, 140, 150].map((d) => line(d, 5)), line(5, 0)];
    expect(computeDrops(lines, NOW).drops.finishing).toBe(0);
  });
});

describe('effective', () => {
  it('kesintiyi çıkarır, 1in altına inmez', () => {
    const e = effective({ ...base, defending: 5 }, { pace: 8, stamina: 0, shooting: 0, finishing: 0, passing: 0, defending: 15 });
    expect(e.pace).toBe(72);
    expect(e.defending).toBe(1);
  });
});

describe('formSwing: kartın çöküşü ve yükselişi', () => {
  const { formSwing, shownOverall } = jest.requireActual('@/domain/cards');
  const at = new Date('2026-12-25T12:00:00Z');
  const L = (days: number, rating: number | null) => ({ date: new Date(at.getTime() - days * 86_400_000), goals: 0, assists: 0, keyPasses: 0, rating });
  test('son maç 1,5+ düşükse çöküş, genel puan geçici düşer', () => {
    const f = formSwing([L(30, 8), L(1, 6), L(8, 8), L(15, 7), L(3, null)], at);
    expect(f).toMatchObject({ kind: 'crash', last: 6, points: 8 });
    expect(shownOverall(82, f)).toBe(74);
  });
  test('1,5+ yüksekse yükseliş, puan artmaz', () => {
    const f = formSwing([L(1, 9), L(8, 7), L(15, 7), L(22, 7)], at);
    expect(f.kind).toBe('rise');
    expect(shownOverall(82, f)).toBe(82);
  });
  test('az fark, az maç ya da eski maçta değişim yok; düşüş en çok 15', () => {
    expect(formSwing([L(1, 6), L(8, 7), L(15, 7), L(22, 7)], at)).toBeNull();
    expect(formSwing([L(1, 2), L(8, 9), L(15, 9)], at)).toBeNull();
    expect(formSwing([L(31, 2), L(38, 9), L(45, 9), L(52, 9)], at)).toBeNull();
    expect(formSwing([L(1, 1), L(8, 9), L(15, 9), L(22, 9)], at).points).toBe(15);
  });
});
