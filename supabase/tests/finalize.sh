#!/usr/bin/env bash
# Uçtan uca: vadesi geçmiş bir maç kur, finalize-matches'i çalıştır, kesinleştiğini doğrula.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}
G=e0000000-0000-0000-0000-000000000001
M=e0000000-0000-0000-0000-0000000000ee
cleanup() {
  psql "$DB" -qX -c "delete from public.groups where id='$G'; delete from auth.users where email like 'e2e-%@test.local';" >/dev/null
}
trap cleanup EXIT
cleanup
psql "$DB" -qX -v ON_ERROR_STOP=1 >/dev/null <<SQL
insert into auth.users (id, email) select ('e2000000-0000-0000-0000-' || lpad(i::text,12,'0'))::uuid, 'e2e-' || i || '@test.local' from generate_series(1,5) i;
insert into public.profiles (id, display_name) select ('e2000000-0000-0000-0000-' || lpad(i::text,12,'0'))::uuid, 'E' || i from generate_series(1,5) i;
insert into public.groups (id, name, invite_code) values ('$G','E2E','E2E00001');
insert into public.group_members (group_id, user_id) select '$G', ('e2000000-0000-0000-0000-' || lpad(i::text,12,'0'))::uuid from generate_series(1,5) i;
insert into public.matches (id, group_id, venue_name, starts_at, ends_at, players_per_team, status, ended_at, score_state, score_confirmed_at)
  values ('$M', '$G', 'S', now()-interval '27 hours', now()-interval '26 hours', 4, 'ended', now()-interval '25 hours', 'confirmed', now()-interval '25 hours');
insert into public.match_participants (id, match_id, user_id, role, attendance)
  select ('e1000000-0000-0000-0000-' || lpad(i::text,12,'0'))::uuid, '$M', ('e2000000-0000-0000-0000-' || lpad(i::text,12,'0'))::uuid, 'player', 'going' from generate_series(1,5) i;
insert into public.ratings (match_id, rater_participant_id, ratee_participant_id, score)
  select '$M', ('e1000000-0000-0000-0000-' || lpad(r::text,12,'0'))::uuid, ('e1000000-0000-0000-0000-' || lpad(e::text,12,'0'))::uuid, 4 + e
  from generate_series(1,5) r, generate_series(1,5) e where r <> e;
SQL
KEY=$(npx supabase status -o json 2>/dev/null | python3 -c "import json,sys; print(json.load(sys.stdin)['SERVICE_ROLE_KEY'])")
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=$KEY deno run -A --node-modules-dir=none supabase/tests/finalize_call.ts
STATUS=$(psql "$DB" -XtAc "select status from public.matches where id='$M'")
MVP=$(psql "$DB" -XtAc "select p.user_id from public.match_player_scores s join public.match_participants p on p.id = s.participant_id where s.match_id='$M' and s.is_mvp")
STATS=$(psql "$DB" -XtAc "select count(*) from public.player_group_stats where group_id='$G' and rating is not null")
echo "status=$STATUS mvp=$MVP stats=$STATS"
[[ "$STATUS" == finalized && "$MVP" == e2000000-0000-0000-0000-000000000005 && "$STATS" == 5 ]] && echo "finalize e2e: ok" || { echo "finalize e2e: FAIL"; exit 1; }
