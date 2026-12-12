import { createOutbox, memoryStore, type PendingGoal } from '@/live/outbox';

const goal = (id: string, minute = 1): PendingGoal => ({ id, matchId: 'm1', team: 'A', scorerId: 's', ownGoal: false, minute });

test('gönderim hata verirse gol kuyrukta kalır', async () => {
  const store = memoryStore();
  const send = jest.fn().mockRejectedValue(new Error('offline'));
  const box = createOutbox(store, send);
  await box.enqueue(goal('g1'));
  expect(await box.flush()).toEqual({ sent: 0, failed: 1 });
  expect((await box.pending()).map((g) => g.id)).toEqual(['g1']);
});

test('başarılı flush kuyruğu boşaltır', async () => {
  const store = memoryStore();
  const send = jest.fn().mockResolvedValue(undefined);
  const box = createOutbox(store, send);
  await box.enqueue(goal('g1'));
  await box.enqueue(goal('g2'));
  expect(await box.flush()).toEqual({ sent: 2, failed: 0 });
  expect(await box.pending()).toEqual([]);
});

test('aynı id iki kez eklenirse kuyrukta tek kayıt olur', async () => {
  const box = createOutbox(memoryStore(), jest.fn());
  await box.enqueue(goal('g1'));
  await box.enqueue(goal('g1'));
  expect(await box.pending()).toHaveLength(1);
});

test('uygulama yeniden açılınca bekleyen gol durur', async () => {
  const store = memoryStore();
  await createOutbox(store, jest.fn().mockRejectedValue(new Error('x'))).enqueue(goal('g1'));
  const reopened = createOutbox(store, jest.fn());
  expect((await reopened.pending()).map((g) => g.id)).toEqual(['g1']);
});

test('flush sırayı korur ve ilk hatada durur', async () => {
  const sent: string[] = [];
  const send = jest.fn(async (g: PendingGoal) => {
    if (g.id === 'g2') throw new Error('x');
    sent.push(g.id);
  });
  const box = createOutbox(memoryStore(), send);
  for (const id of ['g1', 'g2', 'g3']) await box.enqueue(goal(id));
  expect(await box.flush()).toEqual({ sent: 1, failed: 2 });
  expect(sent).toEqual(['g1']);
  expect((await box.pending()).map((g) => g.id)).toEqual(['g2', 'g3']);
});

test('silme işlemi de kuyruğa girer ve henüz gönderilmemiş gol silinince ikisi de düşer', async () => {
  const send = jest.fn();
  const box = createOutbox(memoryStore(), send);
  await box.enqueue(goal('g1'));
  await box.remove('g1');
  expect(await box.pending()).toEqual([]);
  await box.flush();
  expect(send).not.toHaveBeenCalled();
});
