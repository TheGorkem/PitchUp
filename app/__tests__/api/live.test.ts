import { PermanentError, sendGoal } from '@/api/live';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
const rpc = supabase.rpc as unknown as jest.Mock;
const goal = { id: 'g1', matchId: 'm1', team: 'A' as const, scorerId: 'p1', ownGoal: false, minute: 3 };

test('iş kuralı reddi kalıcıdır', async () => {
  rpc.mockResolvedValueOnce({ error: { code: 'P0001', message: 'assist_is_scorer' } });
  await expect(sendGoal(goal)).rejects.toBeInstanceOf(PermanentError);
  rpc.mockResolvedValueOnce({ error: { code: '42501', message: 'forbidden' } });
  await expect(sendGoal(goal)).rejects.toBeInstanceOf(PermanentError);
});

test('geçici sunucu hataları kuyrukta kalır', async () => {
  for (const error of [
    { code: 'PGRST301', message: 'JWT expired' },
    { code: 'PGRST002', message: 'Could not query the database for the schema cache' },
    { code: '40001', message: 'could not serialize access' },
    { code: '', message: 'Network request failed' },
  ]) {
    rpc.mockResolvedValueOnce({ error });
    const e = await sendGoal(goal).catch((x) => x);
    expect(e).not.toBeInstanceOf(PermanentError);
  }
});
