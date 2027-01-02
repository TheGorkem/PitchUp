const mockRpc = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => mockRpc(...a) } }));
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveScore, syncScores } from '@/lib/arcadeStore';

const stored = async () => JSON.parse((await AsyncStorage.getItem('halisaha:arcade:v1')) ?? '{}');

test('skor telefona yazılır, gönderilemezse bekler, bağlantı gelince hesaba gider', async () => {
  await saveScore('guest', 'penalty', 30);
  expect((await stored()).guest.penalty.best).toBe(30);

  mockRpc.mockResolvedValue({ error: { message: 'Network request failed' } });
  expect(await syncScores('u1')).toBe(false);
  expect(Object.values((await stored()).u1.penalty.pending)).toMatchObject([{ score: 30 }]);

  mockRpc.mockClear();
  mockRpc.mockResolvedValue({ error: null });
  expect(await syncScores('u1')).toBe(true);
  expect(mockRpc).toHaveBeenCalledWith('submit_arcade_score', { p_game: 'penalty', p_score: 30, p_played_at: expect.any(String) });
  expect((await stored()).u1.penalty).toEqual({ best: 30, pending: {} });
  expect(await syncScores('u1')).toBe(false);
  expect(mockRpc).toHaveBeenCalledTimes(1);
});

test('gönderim sürerken yapılan daha iyi skor da gider', async () => {
  await saveScore('u1', 'save', 10);
  mockRpc.mockClear();
  mockRpc.mockImplementationOnce(async () => {
    await new Promise((r) => setTimeout(r, 5));
    await saveScore('u1', 'save', 99);
    return { error: null };
  });
  await syncScores('u1');
  expect(mockRpc.mock.calls.map((c) => c[1].p_score)).toEqual([10, 99]);
});
