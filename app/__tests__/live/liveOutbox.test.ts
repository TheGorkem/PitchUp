jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
import { endMatchSafely } from '@/live/liveOutbox';
import { AppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';

test('gönderilemeyen gol varken maç bitirilmez', async () => {
  const end = jest.fn();
  const outbox = { flush: jest.fn(async () => ({ sent: 0, failed: 2 })) };
  await expect(endMatchSafely('m1', outbox, end)).rejects.toEqual(new AppError('pending_goals', tr.live.pendingBeforeEnd(2)));
  expect(end).not.toHaveBeenCalled();
});

test('kuyruk boşalınca maç biter', async () => {
  const end = jest.fn();
  const outbox = { flush: jest.fn(async () => ({ sent: 2, failed: 0 })) };
  await endMatchSafely('m1', outbox, end);
  expect(end).toHaveBeenCalledWith('m1');
});
