import { assertEquals } from 'jsr:@std/assert@1';
import { finalizeDueMatches, type FinalizeDb } from './finalize.ts';

const fakeDb = (over: Partial<FinalizeDb> = {}) => {
  const calls: { finalize: unknown[][]; autoEnd: number } = { finalize: [], autoEnd: 0 };
  const db: FinalizeDb = {
    autoEnd: async () => void calls.autoEnd++,
    dueMatches: async () => ['m1', 'm2'],
    ratingInputs: async (m) => ({
      match: m === 'm1'
        ? [1, 2, 3, 4].flatMap((r) => [
            { rater: `u${r}`, ratee: 'pA', score: 8 },
            { rater: `u${r}`, ratee: 'pB', score: 5 },
          ])
        : [],
      history: {},
      all: [8, 5, 8, 5, 8, 5, 8, 5],
    }),
    finalize: async (...args) => void calls.finalize.push(args),
    ...over,
  };
  return { db, calls };
};

Deno.test('vadesi gelen her maç hesaplanıp kesinleştirilir', async () => {
  const { db, calls } = fakeDb();
  const r = await finalizeDueMatches(db);
  assertEquals(calls.autoEnd, 1);
  assertEquals(r, { finalized: 2, failed: [] });
  const [m1, scores, counts, mvp] = calls.finalize[0];
  assertEquals(m1, 'm1');
  assertEquals(counts, true);
  assertEquals(mvp, 'pA');
  assertEquals((scores as { participant_id: string }[]).map((s) => s.participant_id).sort(), ['pA', 'pB']);
  // puan verilmemiş maç da kesinleşir, puansız
  assertEquals(calls.finalize[1], ['m2', [], false, null]);
});

Deno.test('bir maç hata verirse diğerleri devam eder', async () => {
  const { db, calls } = fakeDb({
    finalize: async (m) => {
      if (m === 'm1') throw new Error('boom');
      calls.finalize.push([m]);
    },
  });
  const r = await finalizeDueMatches(db);
  assertEquals(r, { finalized: 1, failed: ['m1'] });
  assertEquals(calls.finalize, [['m2']]);
});

Deno.test('4ten az puancılı maçta tek tek puan ve MVP gönderilmez (anonimlik)', async () => {
  const { db, calls } = fakeDb({
    dueMatches: async () => ['m3'],
    ratingInputs: async () => ({
      match: [{ rater: 'u1', ratee: 'pA', score: 9 }, { rater: 'u1', ratee: 'pB', score: 4 }],
      history: {},
      all: [9, 4],
    }),
  });
  await finalizeDueMatches(db);
  assertEquals(calls.finalize[0], ['m3', [], false, null]);
});

Deno.test('kesinleşmede maçın oyuncusu oylardan seçilir', async () => {
  const { db, calls } = fakeDb({
    dueMatches: async () => ['m1'],
    ratingInputs: async () => ({
      match: [1, 2, 3, 4].flatMap((r) => [
        { rater: `u${r}`, ratee: 'pA', score: 8 },
        { rater: `u${r}`, ratee: 'pB', score: 5 },
      ]),
      history: {},
      all: [8, 5, 8, 5, 8, 5, 8, 5],
      mvp_votes: { pB: 3, pA: 1 },
    }),
  });
  await finalizeDueMatches(db);
  assertEquals(calls.finalize[0][3], 'pB');
});
