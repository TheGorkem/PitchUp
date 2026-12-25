#!/usr/bin/env bash
# Son kadro yeri için eşzamanlı iki "Geliyorum": biri going, biri waitlist olmalı.
set -euo pipefail
DB=${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}
M=00000000-0000-0000-0000-0000000c00bb
G=00000000-0000-0000-0000-0000000c00aa
U1=00000000-0000-0000-0000-0000000c0001
U2=00000000-0000-0000-0000-0000000c0002
cleanup() {
  psql "$DB" -qX -c "delete from public.groups where id='$G'; delete from auth.users where id in ('$U1','$U2');" >/dev/null
}
trap cleanup EXIT
cleanup
psql "$DB" -qX -v ON_ERROR_STOP=1 >/dev/null <<SQL
insert into auth.users (id, email) values ('$U1','c1@test.local'), ('$U2','c2@test.local');
insert into public.profiles (id, display_name) values ('$U1','C1'), ('$U2','C2');
insert into public.groups (id, name, invite_code, created_by) values ('$G','C','CONC0001','$U1');
insert into public.group_members (group_id, user_id) values ('$G','$U1'), ('$G','$U2');
insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team)
  values ('$M','$G','$U1','S', now() + interval '1 day', now() + interval '1 day 1 hour', 4);
insert into public.match_participants (match_id, guest_name, role, attendance)
  select '$M', 'G' || i, 'guest', 'going' from generate_series(1, 7) i;
SQL
join_sql() {
  cat <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"$1","role":"authenticated"}', true) \gset
select attendance from public.set_attendance('$M', 'going');
select pg_sleep($2);
commit;
SQL
}
OUT1=$(mktemp); OUT2=$(mktemp)
join_sql "$U1" 0.5 | psql "$DB" -qXtA -v ON_ERROR_STOP=1 > "$OUT1" &
P1=$!
sleep 0.1
join_sql "$U2" 0 | psql "$DB" -qXtA -v ON_ERROR_STOP=1 > "$OUT2" &
P2=$!
wait $P1 $P2
A1=$(grep -E 'going|waitlist' "$OUT1"); A2=$(grep -E 'going|waitlist' "$OUT2")
GOING=$(psql "$DB" -qXtA -c "select count(*) from public.match_participants where match_id='$M' and attendance='going'")
echo "c1=$A1 c2=$A2 going=$GOING"
if [[ "$A1" == "going" && "$A2" == "waitlist" && "$GOING" == "8" ]]; then echo "concurrency: ok"; else echo "concurrency: FAIL"; exit 1; fi
