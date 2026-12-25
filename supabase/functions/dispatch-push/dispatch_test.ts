import { assertEquals, assertMatch } from 'jsr:@std/assert@1';
import { dispatchPending, messageFor, type PushDb, type Pending } from './dispatch.ts';

const pending = (id: number, tokens: string[], kind = 'teams_final'): Pending => ({
  id, user_id: `u${id}`, kind, payload: { match_id: 'm1' }, tokens,
});

const fake = (rows: Pending[]) => {
  const calls = { sent: [] as number[], deleted: [] as string[] };
  const db: PushDb = {
    pending: async () => rows,
    markSent: async (ids) => void calls.sent.push(...ids),
    deleteTokens: async (t) => void calls.deleted.push(...t),
  };
  return { db, calls };
};

const okFetch = (errorsFor: string[] = []) => {
  const bodies: { to: string }[][] = [];
  const f = async (_url: string | URL | Request, init?: RequestInit) => {
    const msgs = JSON.parse(String(init!.body)) as { to: string }[];
    bodies.push(msgs);
    return Response.json({
      data: msgs.map((m) => errorsFor.includes(m.to)
        ? { status: 'error', message: 'gone', details: { error: 'DeviceNotRegistered' } }
        : { status: 'ok', id: 'x' }),
    });
  };
  return { f: f as typeof fetch, bodies };
};

Deno.test('başarılı gönderimde sent_at yazılır', async () => {
  const { db, calls } = fake([pending(1, ['T1']), pending(2, ['T2', 'T3'])]);
  const { f, bodies } = okFetch();
  const r = await dispatchPending(db, f);
  assertEquals(calls.sent.sort(), [1, 2]);
  assertEquals(bodies[0].map((m) => m.to), ['T1', 'T2', 'T3']);
  assertEquals(r, { sent: 2, removedTokens: 0 });
});

Deno.test('DeviceNotRegistered yanıtında token silinir, bildirim yine gönderildi sayılır', async () => {
  const { db, calls } = fake([pending(1, ['T1', 'DEAD'])]);
  const { f } = okFetch(['DEAD']);
  await dispatchPending(db, f);
  assertEquals(calls.deleted, ['DEAD']);
  assertEquals(calls.sent, [1]);
});

Deno.test('mesajlar 100erlik gruplarla gönderilir', async () => {
  const rows = Array.from({ length: 150 }, (_, i) => pending(i + 1, [`T${i}`]));
  const { db, calls } = fake(rows);
  const { f, bodies } = okFetch();
  await dispatchPending(db, f);
  assertEquals(bodies.map((b) => b.length), [100, 50]);
  assertEquals(calls.sent.length, 150);
});

Deno.test('Expo hata verirse o gruptaki bildirimler bekler, sonra tekrar denenir', async () => {
  const { db, calls } = fake([pending(1, ['T1'])]);
  const f = (async () => new Response('boom', { status: 500 })) as typeof fetch;
  await dispatchPending(db, f);
  assertEquals(calls.sent, []);
});

Deno.test('tokenı olmayan kullanıcının bildirimi gönderildi işaretlenir', async () => {
  const { db, calls } = fake([pending(1, [])]);
  const { f, bodies } = okFetch();
  await dispatchPending(db, f);
  assertEquals(bodies.length, 0);
  assertEquals(calls.sent, [1]);
});

Deno.test('her tür için Türkçe metin ve maç verisi', () => {
  for (const kind of ['match_created', 'reminder', 'promoted', 'teams_final', 'teams_need_update', 'rating_open', 'results_ready', 'dispute_raised', 'reminder_soon', 'report']) {
    const m = messageFor(kind, { match_id: 'm1', venue: 'Yıldız Halısaha', starts_at: '2026-12-19T17:00:00Z' });
    assertEquals(m.data, { match_id: 'm1', kind });
    assertEquals(m.title.length > 0 && m.body.length > 0, true);
  }
  assertMatch(messageFor('reminder', { match_id: 'm1', venue: 'Yıldız', starts_at: '2026-12-19T17:00:00Z' }).body, /Yıldız.*20:00/);
});

Deno.test('kaptan bildirimi takımı söyler', () => {
  assertMatch(messageFor('captain', { match_id: 'm1', team: 'B' }).body, /Turuncular/);
  assertEquals(messageFor('captain', { match_id: 'm1', team: 'A' }).data, { match_id: 'm1', kind: 'captain' });
});

Deno.test('skor onayı bildirimleri', () => {
  assertMatch(messageFor('score_pending', { match_id: 'm1', score_a: 5, score_b: 3 }).body, /5–3/);
  assertEquals(messageFor('score_pending', { match_id: 'm1' }).data, { match_id: 'm1', kind: 'score_pending' });
  assertEquals(messageFor('score_disputed', { match_id: 'm1' }).title, 'Skora itiraz');
});

Deno.test('2 saat kala hatırlatması saati ve sahayı söyler', () => {
  const m = messageFor('reminder_soon', { match_id: 'm1', venue: 'Yıldız', starts_at: '2026-12-19T17:00:00Z' });
  assertEquals(m.title, 'Maça 2 saat kaldı');
  assertMatch(m.body, /Yıldız.*20:00/);
});
