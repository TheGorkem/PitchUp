import {
  badgeHolders, bestPairs, filterByRange, formTrend, leaders, seasonBadges, seasonTable, teamOfWeek, rangeStart, type SeasonMatch,
} from '@/domain/season';

const p = (userId: string, team: 'A' | 'B', goals = 0, assists = 0, score: number | null = 6, extra: Partial<{ mvp: boolean; gk: boolean }> = {}) => ({
  userId, name: userId.toUpperCase(), team, goals, assists, score, mvp: !!extra.mvp, gk: !!extra.gk,
});

// Üç maç: ali ve can hep aynı takımda
const matches: SeasonMatch[] = [
  { id: 'm1', startsAt: '2026-12-01T17:00:00Z', scoreA: 3, scoreB: 1, players: [p('ali', 'A', 2, 1, 8, { mvp: true }), p('can', 'A', 1, 0, 7), p('emre', 'B', 1, 0, 6), p('veli', 'B', 0, 0, 5, { gk: true })] },
  { id: 'm2', startsAt: '2026-12-08T17:00:00Z', scoreA: 2, scoreB: 2, players: [p('ali', 'A', 0, 2, 6), p('can', 'A', 2, 0, 7.5), p('emre', 'B', 2, 0, 8, { mvp: true }), p('veli', 'B', 0, 0, 6, { gk: true })] },
  { id: 'm3', startsAt: '2026-12-15T17:00:00Z', scoreA: 4, scoreB: 0, players: [p('ali', 'A', 3, 0, 9, { mvp: true }), p('can', 'A', 1, 1, 7), p('emre', 'B', 0, 0, 5), p('veli', 'B', 0, 0, 4, { gk: true })] },
];

test('puan tablosu: galibiyet 3, beraberlik 1; puan, averaj ve gole göre sıralı', () => {
  const t = seasonTable(matches);
  expect(t.map((r) => r.userId)).toEqual(['ali', 'can', 'emre', 'veli']);
  expect(t[0]).toMatchObject({ played: 3, won: 2, drawn: 1, lost: 0, points: 7, goals: 5, assists: 3, mvps: 2, goalDiff: 6 });
  expect(t[2]).toMatchObject({ points: 1, goalDiff: -6, mvps: 1 });
  expect(t[0].avgScore).toBeCloseTo(23 / 3);
  expect(t[0].form).toEqual(['W', 'D', 'W']);
});

test('puanı olmayan maç ortalamaya girmez', () => {
  const t = seasonTable([{ ...matches[0], players: [p('ali', 'A', 0, 0, null), p('emre', 'B')] }]);
  expect(t.find((r) => r.userId === 'ali')!.avgScore).toBeNull();
});

test('gol ve asist krallığı, eşitlikte daha az maç oynayan önde', () => {
  const t = seasonTable(matches);
  expect(leaders(t, 'goals').map((r) => [r.userId, r.goals])).toEqual([['ali', 5], ['can', 4], ['emre', 3]]);
  expect(leaders(t, 'assists')[0]).toMatchObject({ userId: 'ali', assists: 3 });
  // sıfırlar listelenmez
  expect(leaders(t, 'assists').map((r) => r.userId)).toEqual(['ali', 'can']);
});

test('form oku: son maçlar sezon ortalamasının belirgin üstündeyse yukarı', () => {
  expect(formTrend([6, 6, 6, 8, 8, 8])).toBe('up');
  expect(formTrend([8, 8, 8, 6, 6, 5])).toBe('down');
  expect(formTrend([7, 7, 7, 7])).toBe('flat');
  expect(formTrend([9])).toBe('flat');
});

test('haftanın takımı son maç haftasından: bir kaleci + en yüksek puanlılar', () => {
  const w = teamOfWeek(matches, 5);
  expect(w.matchIds).toEqual(['m3']);
  expect(w.players[0]).toMatchObject({ userId: 'veli', gk: true });
  expect(w.players.slice(1).map((x) => x.userId)).toEqual(['ali', 'can', 'emre']);
});

test('rozetler: hat-trick, gol kralı, demir adam, seri galibiyet', () => {
  const b = seasonBadges(matches);
  expect(b.ali).toEqual(expect.arrayContaining(['hatTrick', 'topScorer', 'ironMan', 'mvpCollector']));
  expect(b.can).toEqual(expect.arrayContaining(['ironMan']));
  expect(b.can).not.toContain('hatTrick');
  const streak = seasonBadges([...matches, { ...matches[2], id: 'm4', startsAt: '2026-12-22T17:00:00Z' }, { ...matches[2], id: 'm5', startsAt: '2026-12-29T17:00:00Z' }]);
  expect(streak.ali).toContain('winStreak');
});

test('en iyi ikililer: birlikte en az 2 maç, kazanma oranına göre', () => {
  const pairs = bestPairs(matches);
  expect(pairs[0]).toMatchObject({ a: 'ali', b: 'can', played: 3, won: 2 });
  expect(pairs.find((x) => x.a === 'ali' && x.b === 'emre')).toBeUndefined();
});

test('tarih aralığı: bu ay, son 3 ay, bu yıl, tümü', () => {
  const now = new Date('2026-12-20T12:00:00Z');
  expect(rangeStart('month', now)!.toISOString()).toBe('2026-11-30T21:00:00.000Z');
  expect(rangeStart('year', now)!.toISOString()).toBe('2025-12-31T21:00:00.000Z');
  expect(rangeStart('all', now)).toBeNull();
  expect(filterByRange(matches, new Date('2026-12-05T00:00:00Z')).map((m) => m.id)).toEqual(['m2', 'm3']);
});

test('ikililerde her oyuncu bir kez görünür', () => {
  const four = [1, 2, 3].map((i) => ({
    id: `x${i}`, startsAt: `2026-12-0${i}T17:00:00Z`, scoreA: 2, scoreB: 0,
    players: [p('ali', 'A'), p('can', 'A'), p('deniz', 'A'), p('emre', 'B')],
  }));
  const ids = bestPairs(four).flatMap((x) => [x.a, x.b]);
  expect(new Set(ids).size).toBe(ids.length);
});

test('rozetler rozet başına gruplanır, önemli olanlar önce', () => {
  expect(badgeHolders({ ali: ['ironMan', 'topScorer'], can: ['ironMan'] })).toEqual([
    { badge: 'topScorer', userIds: ['ali'] },
    { badge: 'ironMan', userIds: ['ali', 'can'] },
  ]);
});
