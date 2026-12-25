import { bracketSize, knockoutFixtures, leagueFixtures, leagueTable, roundName, type Fixture } from '@/domain/tournament';

test('lig: her takım her takımla bir kez, her turda bir takım en fazla bir maç', () => {
  const f = leagueFixtures(4);
  expect(f).toHaveLength(6);
  const pairs = new Set(f.map((x) => [x.home, x.away].sort().join('-')));
  expect(pairs.size).toBe(6);
  for (const r of [1, 2, 3]) {
    const teams = f.filter((x) => x.round === r).flatMap((x) => [x.home, x.away]);
    expect(new Set(teams).size).toBe(teams.length);
  }
});

test('lig: tek sayıda takımda her turda bir takım bay geçer', () => {
  const f = leagueFixtures(5);
  expect(f).toHaveLength(10);
  expect(Math.max(...f.map((x) => x.round))).toBe(5);
  expect(f.every((x) => x.home !== null && x.away !== null)).toBe(true);
});

test('eleme: 6 takımda 8lik tablo, ilk iki takım bay geçer', () => {
  expect(bracketSize(6)).toBe(8);
  const f = knockoutFixtures(6);
  const r1 = f.filter((x) => x.round === 1);
  expect(r1).toHaveLength(4);
  expect(r1.filter((x) => x.away === null).map((x) => x.home).sort()).toEqual([0, 1]);
  expect(f.filter((x) => x.round === 2)).toHaveLength(2);
  expect(f.filter((x) => x.round === 3)).toHaveLength(1);
  expect(f.filter((x) => x.round > 1).every((x) => x.home === null && x.away === null)).toBe(true);
});

test('tur adları', () => {
  expect(roundName(3, 3)).toBe('Final');
  expect(roundName(2, 3)).toBe('Yarı final');
  expect(roundName(1, 3)).toBe('Çeyrek final');
  expect(roundName(1, 4)).toBe('1. tur');
});

test('lig tablosu: galibiyet 3, beraberlik 1; puan, averaj, atılan gol', () => {
  const played: Fixture[] = [
    { round: 1, slot: 0, home: 0, away: 1, homeScore: 3, awayScore: 1 },
    { round: 1, slot: 1, home: 2, away: 3, homeScore: 2, awayScore: 2 },
    { round: 2, slot: 0, home: 0, away: 2, homeScore: 0, awayScore: 1 },
    { round: 2, slot: 1, home: 1, away: 3, homeScore: null, awayScore: null },
  ];
  const t = leagueTable(4, played);
  expect(t.map((r) => r.team)).toEqual([2, 0, 3, 1]);
  expect(t[0]).toMatchObject({ played: 2, won: 1, drawn: 1, lost: 0, gf: 3, ga: 2, points: 4 });
  expect(t[3]).toMatchObject({ played: 1, points: 0, gf: 1, ga: 3 });
});
