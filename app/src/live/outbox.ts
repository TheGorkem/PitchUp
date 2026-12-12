import AsyncStorage from '@react-native-async-storage/async-storage';

export type PendingGoal = {
  id: string;
  matchId: string;
  team: 'A' | 'B';
  scorerId: string;
  assistId?: string;
  keyPassId?: string;
  ownGoal: boolean;
  minute: number;
};

type Op = { kind: 'goal'; goal: PendingGoal } | { kind: 'delete'; id: string; matchId: string };

export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export const memoryStore = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v) };
};

export const asyncStorageStore: KeyValueStore = {
  get: (k) => AsyncStorage.getItem(k),
  set: (k, v) => AsyncStorage.setItem(k, v),
};

const KEY = 'halisaha.outbox.v1';

/**
 * Maç içi kayıtların çevrimdışı kuyruğu. Kayıtlar önce telefonda saklanır, `flush` ile sırayla gönderilir.
 * Gol id'leri istemcide üretilir; sunucu aynı id'yi ikinci kez kaydetmez, bu yüzden tekrar gönderim güvenlidir.
 */
export function createOutbox(
  store: KeyValueStore,
  sendGoal: (g: PendingGoal) => Promise<void>,
  sendDelete: (id: string) => Promise<void> = async () => {},
) {
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = chain.then(fn, fn);
    chain = next.catch(() => {});
    return next;
  };
  const read = async (): Promise<Op[]> => JSON.parse((await store.get(KEY)) ?? '[]');
  const write = (ops: Op[]) => store.set(KEY, JSON.stringify(ops));

  return {
    enqueue: (g: PendingGoal) =>
      serial(async () => {
        const ops = await read();
        if (ops.some((o) => o.kind === 'goal' && o.goal.id === g.id)) return;
        await write([...ops, { kind: 'goal', goal: g }]);
      }),

    remove: (id: string, matchId = '') =>
      serial(async () => {
        const ops = await read();
        const queued = ops.find((o) => o.kind === 'goal' && o.goal.id === id);
        if (queued) await write(ops.filter((o) => o !== queued));
        else await write([...ops, { kind: 'delete', id, matchId }]);
      }),

    pending: async (): Promise<PendingGoal[]> =>
      (await read()).flatMap((o) => (o.kind === 'goal' ? [o.goal] : [])),

    pendingDeletes: async (): Promise<string[]> =>
      (await read()).flatMap((o) => (o.kind === 'delete' ? [o.id] : [])),

    flush: () =>
      serial(async () => {
        let ops = await read();
        let sent = 0;
        while (ops.length) {
          const op = ops[0];
          try {
            if (op.kind === 'goal') await sendGoal(op.goal);
            else await sendDelete(op.id);
          } catch {
            break;
          }
          sent++;
          ops = ops.slice(1);
          await write(ops);
        }
        return { sent, failed: ops.length };
      }),
  };
}

export type Outbox = ReturnType<typeof createOutbox>;
