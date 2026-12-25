import { duelPair, duelRanking, fantasyPoints, squadTable, SQUAD_SIZE } from '@/domain/games';
import type { SeasonMatch } from '@/domain/season';

const p = (userId: string, team: 'A' | 'B', o: Partial<{ goals: number; assists: number; score: number | null; mvp: boolean }> = {}) => ({
  userId, name: userId, team, goals: 0, assists: 0, score: null, mvp: false, gk: false, ...o,
});

const match: SeasonMatch = {
  id: 'm1', startsAt: '2026-12-10T18:00:00Z', scoreA: 3, scoreB: 1,
  players: [p('ali', 'A', { goals: 2, assists: 1, score: 8.4, mvp: true }), p('veli', 'B', { goals: 1, score: 6 }), p('can', 'A')],
};

test('kadro puanı: oynadı 1, galibiyet 2, gol 4, asist 3, maçın oyuncusu 5, 8+ puan 2', () => {
  expect(fantasyPoints(match.players[0], true)).toBe(1 + 2 + 8 + 3 + 5 + 2);
  expect(fantasyPoints(match.players[1], false)).toBe(1 + 4);
  expect(SQUAD_SIZE).toBe(5);
});

test('kadro ligi: kadrodaki oyuncuların puanları toplanır, çoktan aza sıralanır', () => {
  const rows = squadTable([match], { u1: ['veli'], u2: ['ali', 'can'], u3: [] });
  expect(rows.map((r) => [r.userId, r.points])).toEqual([['u2', 21 + 3], ['u1', 5], ['u3', 0]]);
  expect(rows[0].best).toEqual({ playerId: 'ali', points: 21 });
});

test('kim daha iyi: oy veren kendisi gelmez, iki farklı oyuncu gelir', () => {
  const seq = [0, 0.99, 0.5];
  let i = 0;
  const pair = duelPair(['me', 'a', 'b', 'c'], 'me', () => seq[i++ % seq.length]);
  expect(pair).toHaveLength(2);
  expect(pair).not.toContain('me');
  expect(new Set(pair).size).toBe(2);
  expect(duelPair(['me', 'a'], 'me')).toBeNull();
});

test('kim daha iyi sıralaması: kazanma oranı, eşitlikte çok oy alan önde', () => {
  const rows = duelRanking([
    { winner: 'a', loser: 'b' }, { winner: 'a', loser: 'c' }, { winner: 'b', loser: 'c' },
    { winner: 'c', loser: 'b' }, { winner: 'd', loser: 'c' },
  ]);
  expect(rows.map((r) => r.userId)).toEqual(['a', 'd', 'b', 'c']);
  expect(rows[0]).toMatchObject({ wins: 2, losses: 0, pct: 100 });
  expect(rows[3]).toMatchObject({ wins: 1, losses: 3, pct: 25 });
});

test('ay anahtarı Türkiye saatine göre; ilk maç başlayınca kadro kilitlenir', () => {
  const { monthKey, squadLocked } = require('@/domain/games');
  const start = new Date('2026-11-30T21:00:00Z'); // 1 Aralık 00:00 İstanbul
  expect(monthKey(start)).toBe('2026-12-01');
  const now = new Date('2026-12-05T12:00:00Z');
  expect(squadLocked(['2026-12-06T18:00:00Z'], start, now)).toBe(false);
  expect(squadLocked(['2026-11-28T18:00:00Z', '2026-12-04T18:00:00Z'], start, now)).toBe(true);
});

test('sonradan kurulan kadro yalnızca kurulduktan sonraki maçlardan puan alır', () => {
  const later: SeasonMatch = { ...match, id: 'm2', startsAt: '2026-12-20T18:00:00Z' };
  const rows = squadTable([match, later], { u1: ['ali'], u2: ['ali'] }, { u2: '2026-12-15T00:00:00Z' });
  expect(rows.map((r) => [r.userId, r.points])).toEqual([['u1', 42], ['u2', 21]]);
});
