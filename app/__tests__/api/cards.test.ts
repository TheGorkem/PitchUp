jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
import { toCardView } from '@/api/cards';

test('kart satırından etkin değer ve genel puan', () => {
  const now = new Date('2026-12-23T12:00:00Z');
  const ago = (d: number) => new Date(now.getTime() - d * 86_400_000);
  const lines = [...[40, 50, 60, 70].map((d) => ({ date: ago(d), goals: 2, assists: 0, keyPasses: 0, rating: null })),
    ...[5, 10, 15].map((d) => ({ date: ago(d), goals: 1, assists: 0, keyPasses: 0, rating: null }))];
  const v = toCardView({ user_id: 'u', position: 'fwd', status: 'locked', window_matches: 3,
    pace: 80, stamina: 70, shooting: 85, finishing: 90, passing: 60, defending: 40 }, lines, now);
  expect(v.drops.finishing).toBe(8);
  expect(v.values.finishing).toBe(82);
  expect(v.status).toBe('locked');
  expect(v.overall).toBeGreaterThan(60);
});
