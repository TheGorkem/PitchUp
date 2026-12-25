jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));
import { buildSeasonMatches } from '@/api/season';

test('sezon maçları: misafir, izleyici ve gelmeyenler çıkar; gol, puan ve kaleci işlenir', () => {
  const ms = buildSeasonMatches(
    [
      { id: 'm1', starts_at: '2026-12-01T17:00:00Z', score_a: 2, score_b: 1 },
      { id: 'm2', starts_at: '2026-12-08T17:00:00Z', score_a: null, score_b: null },
    ],
    [
      { id: 'p1', match_id: 'm1', user_id: 'u1', team: 'A', slot: 'gk', attendance: 'going', role: 'player', profiles: { display_name: 'Ali' } },
      { id: 'p2', match_id: 'm1', user_id: null, team: 'A', slot: null, attendance: 'going', role: 'guest', profiles: null },
      { id: 'p3', match_id: 'm1', user_id: 'u3', team: 'B', slot: null, attendance: 'going', role: 'player', profiles: { display_name: 'Can' } },
      { id: 'p4', match_id: 'm1', user_id: 'u4', team: null, slot: null, attendance: 'going', role: 'spectator', profiles: { display_name: 'İzleyici' } },
    ],
    [{ match_id: 'm1', participant_id: 'p3', goals: 1, assists: 0 }],
    [{ match_id: 'm1', participant_id: 'p1', score: 7.5, is_mvp: true }],
  );
  expect(ms).toHaveLength(1);
  expect(ms[0].players).toEqual([
    { userId: 'u1', name: 'Ali', team: 'A', goals: 0, assists: 0, score: 7.5, mvp: true, gk: true },
    { userId: 'u3', name: 'Can', team: 'B', goals: 1, assists: 0, score: null, mvp: false, gk: false },
  ]);
});
