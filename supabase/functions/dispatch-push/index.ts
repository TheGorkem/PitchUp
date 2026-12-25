// Zamanlanmış iş (pg_cron, her dakika) çağırır. Servis anahtarıyla çalışır.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { dispatchPending, type Pending, type PushDb } from './dispatch.ts';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const must = <T>(r: { data: T; error: unknown }): T => {
  if (r.error) throw r.error;
  return r.data;
};

const db: PushDb = {
  pending: async () => must(await sb.rpc('_pending_notifications', { p_limit: 500 })) as Pending[],
  markSent: async (ids) => void must(await sb.rpc('_mark_notifications_sent', { p_ids: ids })),
  deleteTokens: async (tokens) => void must(await sb.rpc('_delete_push_tokens', { p_tokens: tokens })),
};

Deno.serve(async () => Response.json(await dispatchPending(db)));
