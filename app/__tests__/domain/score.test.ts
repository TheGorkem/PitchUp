import { lineWarnings, matchPhase, scoreFromLines, type StatLine } from '@/domain/score';

const L = (participantId: string, team: 'A' | 'B', goals = 0, assists = 0, keyPasses = 0): StatLine => ({ participantId, team, goals, assists, keyPasses });

test('skor oyuncuların gollerinden hesaplanır', () => {
  expect(scoreFromLines([L('a1', 'A', 2), L('a2', 'A', 1, 1), L('b1', 'B', 1)])).toEqual({ A: 3, B: 1 });
  expect(scoreFromLines([])).toEqual({ A: 0, B: 0 });
});

test('takımın asisti golünden fazlaysa uyarı', () => {
  expect(lineWarnings([L('a1', 'A', 1), L('a2', 'A', 0, 2), L('b1', 'B', 0, 0, 3)])).toEqual(['A']);
  expect(lineWarnings([L('a1', 'A', 2, 0), L('a2', 'A', 0, 2)])).toEqual([]);
});

describe('maçın aşaması', () => {
  const now = Date.parse('2026-12-19T20:00:00Z');
  const base = { status: 'planned', score_state: 'none', starts_at: '2026-12-19T18:00:00Z', score_confirmed_at: null };
  test('başlamadan önce planlı, başladıktan sonra skor girilebilir', () => {
    expect(matchPhase({ ...base, starts_at: '2026-12-19T21:00:00Z' }, now)).toBe('planned');
    expect(matchPhase(base, now)).toBe('enterScore');
  });
  test('onay bekliyor, puanlama açık, puanlama kapandı, kesinleşti', () => {
    expect(matchPhase({ ...base, status: 'ended', score_state: 'pending' }, now)).toBe('pending');
    expect(matchPhase({ ...base, status: 'ended', score_state: 'confirmed', score_confirmed_at: '2026-12-19T19:00:00Z' }, now)).toBe('rating');
    expect(matchPhase({ ...base, status: 'ended', score_state: 'confirmed', score_confirmed_at: '2026-12-18T19:00:00Z' }, now)).toBe('results');
    expect(matchPhase({ ...base, status: 'finalized', score_state: 'confirmed' }, now)).toBe('results');
  });
});

test('gereken onay: skoru girenin dışındakilerin yarısından fazlası', () => {
  const { neededApprovals } = require('@/domain/score');
  expect(neededApprovals(5)).toBe(3);
  expect(neededApprovals(4)).toBe(3);
  expect(neededApprovals(13)).toBe(7);
  expect(neededApprovals(0)).toBe(1);
});
