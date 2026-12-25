begin;
\ir _helpers.psql
select plan(2);
select tests.make_users(3);
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(3);
update ctx set m = tests.make_match(g, 3);
update public.matches set status = 'ended', score_state = 'confirmed', ended_at = now(), score_confirmed_at = now() where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(2), 'score', 7)));
select is((select array_agg(rated order by ratee_participant_id) from public.my_rating_status((select m from ctx))), array[true, false], 'kendi verdiğini görür (değer değil)');
select tests.as_user(tests.uid(3));
select is((select bool_or(rated) from public.my_rating_status((select m from ctx))), false, 'başkasının puanlarını görmez');
select * from finish();
rollback;
