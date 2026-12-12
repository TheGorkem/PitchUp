begin;
\ir _helpers.psql
select plan(14);
select tests.make_users(6);
create temp table ctx (g uuid, m uuid, m2 uuid, guest uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(6);
update ctx set m = tests.make_match(g, 5);
insert into public.match_participants (id, match_id, guest_name, role, attendance) select '40000000-0000-0000-0000-0000000000aa', m, 'Misafir', 'guest', 'going' from ctx;
update public.matches set status = 'ended', started_at = now() - interval '26 hours', ended_at = now() - interval '25 hours' where id = (select m from ctx);
insert into public.goal_events (id, match_id, team, scorer_id, assist_id, key_pass_id) select '60000000-0000-0000-0000-000000000001', m, 'A', tests.pid(2), tests.pid(3), tests.pid(4) from ctx;
insert into public.goal_events (id, match_id, team, scorer_id) select '60000000-0000-0000-0000-000000000002', m, 'A', '40000000-0000-0000-0000-0000000000aa' from ctx;
insert into public.goal_events (id, match_id, team, scorer_id, deleted_at) select '60000000-0000-0000-0000-000000000003', m, 'A', tests.pid(2), now() from ctx;
insert into public.goal_events (id, match_id, team, scorer_id, own_goal) select '60000000-0000-0000-0000-000000000004', m, 'B', tests.pid(2), true from ctx;
insert into public.event_disputes (goal_event_id, raised_by) values ('60000000-0000-0000-0000-000000000001', tests.uid(5));
insert into public.ratings (match_id, rater_participant_id, ratee_participant_id, score)
  select (select m from ctx), tests.pid(r), tests.pid(e), 5 + e from generate_series(1, 5) r, generate_series(1, 5) e where r <> e;

-- canlı maç otomatik bitirme
update ctx set m2 = gen_random_uuid();
insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team, status, started_at)
  select m2, g, tests.uid(1), 'S', now() - interval '3 hours', now() - interval '31 minutes', 4, 'live', now() - interval '3 hours' from ctx;
select public._auto_end_matches();
select is((select status::text from public.matches where id = (select m2 from ctx)), 'ended', 'bitiş+30 dk geçen canlı maç otomatik biter');

select public._finalize_match((select m from ctx),
  jsonb_build_array(
    jsonb_build_object('participant_id', tests.pid(2), 'score', 9.0, 'rater_count', 4),
    jsonb_build_object('participant_id', tests.pid(3), 'score', 6.0, 'rater_count', 4),
    jsonb_build_object('participant_id', '40000000-0000-0000-0000-0000000000aa', 'score', 7.0, 'rater_count', 4)),
  true, tests.pid(2));
select is((select status::text from public.matches where id = (select m from ctx)), 'finalized', 'maç kesinleşir');
select is((select status::text from public.event_disputes limit 1), 'expired', 'açık itiraz süresi dolmuş sayılır');
select is((select count(*)::int from public.match_player_scores where match_id = (select m from ctx)), 3, 'maç puanları yazılır');
select is((select is_mvp from public.match_player_scores where participant_id = tests.pid(2)), true, 'MVP işaretlenir');
select is((select count(*)::int from public.player_group_stats where group_id = (select g from ctx)), 5, 'yalnız hesaplı oyunculara istatistik, misafire yok');
select is((select goals from public.player_group_stats where user_id = tests.uid(2)), 1, 'silinen ve kendi kalesine goller sayılmaz');
select is((select assists from public.player_group_stats where user_id = tests.uid(3)), 1, 'asist sayılır');
select is((select key_passes from public.player_group_stats where user_id = tests.uid(4)), 1, 'kilit pas sayılır');
select is((select mvps from public.player_group_stats where user_id = tests.uid(2)), 1, 'MVP sayılır');
-- grup ortalaması = ham puanların ortalaması: (6+7+8+9+10)*4 - ... hesaplanır; Bayes: (3*mean + 9)/4
select is((select rating from public.player_group_stats where user_id = tests.uid(2)),
  round(((3 * (select avg(score) from public.ratings) + 9) / 4)::numeric, 2), 'oyuncu puanı Bayes ortalaması');
select is((select count(*)::int from public.notifications where kind = 'results_ready'), 5, 'oynayanlara sonuç bildirimi');

-- misafir sonradan hesaba bağlanır (U6 maçta yoktu)
select tests.as_user(tests.uid(1));
select public.link_guest('40000000-0000-0000-0000-0000000000aa', tests.uid(6));
select tests.as_postgres();
select is((select goals from public.player_group_stats where user_id = tests.uid(6)), 1, 'misafirin golü bağlanan hesaba geçer');
select tests.as_user(tests.uid(1));
select throws_ok($$select public.link_guest('40000000-0000-0000-0000-0000000000aa', tests.uid(2))$$, 'P0001', 'not_a_guest', 'zaten bağlanmış kayıt tekrar bağlanamaz');
select * from finish();
rollback;
