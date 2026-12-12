import { balanceTeams, randomTeams, type BalancePlayer } from '@/domain/balance';

const p = (id: string, rating: number | null, position: BalancePlayer['position'] = null): BalancePlayer => ({ id, rating, position });
const sum = (ids: string[], players: BalancePlayer[], mean: number) =>
  ids.reduce((s, id) => s + (players.find((x) => x.id === id)!.rating ?? mean), 0);

describe('balanceTeams', () => {
  const eight = [9, 8, 7, 6, 5, 4, 3, 2].map((r, i) => p(`p${i}`, r));

  test('8 oyuncu 4/4 ayrılır ve fark en fazla 1', () => {
    const r = balanceTeams(eight, 6);
    expect(r.A).toHaveLength(4);
    expect(r.B).toHaveLength(4);
    expect(r.diff).toBeLessThanOrEqual(1);
    expect(Math.abs(sum(r.A, eight, 6) - sum(r.B, eight, 6))).toBeCloseTo(r.diff);
  });

  test('iki kaleci varsa her takımda bir kaleci olur', () => {
    const players = [p('k1', 9, 'gk'), p('k2', 8, 'gk'), ...[7, 6, 5, 4, 3, 2].map((r, i) => p(`p${i}`, r, 'mid'))];
    const r = balanceTeams(players, 6);
    const gkIn = (ids: string[]) => ids.filter((id) => id.startsWith('k')).length;
    expect(gkIn(r.A)).toBe(1);
    expect(gkIn(r.B)).toBe(1);
  });

  test('tek kaleci varsa bir takımda olur ve dağılım bozulmaz', () => {
    const players = [p('k1', 5, 'gk'), ...[9, 8, 7, 6, 4, 3, 2].map((r, i) => p(`p${i}`, r))];
    const r = balanceTeams(players, 6);
    expect([...r.A, ...r.B].sort()).toEqual(players.map((x) => x.id).sort());
    expect(r.A.length + r.B.length).toBe(8);
  });

  test('puanı olmayan oyuncu grup ortalaması sayılır', () => {
    const players = [p('a', 10), p('b', null), p('c', null), p('d', 2)];
    const r = balanceTeams(players, 6);
    expect(r.diff).toBe(0);
  });

  test('tek sayıda oyuncuda boylar farkı 1', () => {
    const r = balanceTeams(eight.slice(0, 7), 6);
    expect(Math.abs(r.A.length - r.B.length)).toBe(1);
  });

  test('aynı girdi her zaman aynı sonucu verir, giriş sırası önemsiz', () => {
    const a = balanceTeams(eight, 6);
    const b = balanceTeams([...eight].reverse(), 6);
    expect(b).toEqual(a);
  });
});

describe('randomTeams', () => {
  test('herkes tam bir takıma düşer ve boylar dengeli', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const players = [9, 8, 7, 6, 5, 4, 3].map((r, i) => p(`p${i}`, r));
    const r = randomTeams(players, rng);
    expect([...r.A, ...r.B].sort()).toEqual(players.map((x) => x.id).sort());
    expect(Math.abs(r.A.length - r.B.length)).toBeLessThanOrEqual(1);
  });
});
