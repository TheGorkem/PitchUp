// Zamanlanmış iş (pg_cron, 10 dakikada bir) çağırır. Servis anahtarıyla çalışır.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { finalizeDueMatches, type FinalizeDb } from '../_shared/finalize.ts';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const must = <T>(r: { data: T; error: unknown }): T => {
  if (r.error) throw r.error;
  return r.data;
};

const db: FinalizeDb = {
  autoEnd: async () => void must(await sb.rpc('_auto_end_matches')),
  dueMatches: async () => must(await sb.rpc('_due_matches')) as string[],
  ratingInputs: async (m) => must(await sb.rpc('_rating_inputs', { p_match: m })),
  finalize: async (m, scores, counts, mvp) =>
    void must(await sb.rpc('_finalize_match', { p_match: m, p_scores: scores, p_counts: counts, p_mvp: mvp })),
};

Deno.serve(async () => {
  const result = await finalizeDueMatches(db);
  return Response.json(result, { status: result.failed.length ? 207 : 200 });
});
