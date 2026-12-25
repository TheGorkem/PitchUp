begin;
\ir _helpers.psql
select plan(15);
select tests.make_users(7);
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(6);

-- Kim daha iyi?
select tests.as_user(tests.uid(1));
select lives_ok($$ select public.vote_duel((select g from ctx), tests.uid(2), tests.uid(3)) $$, 'üye oy verir');
select lives_ok($$ select public.vote_duel((select g from ctx), tests.uid(3), tests.uid(2)) $$, 'aynı ikiliye tekrar oy fikrini değiştirir');
select throws_ok($$ select public.vote_duel((select g from ctx), tests.uid(1), tests.uid(2)) $$, 'self_vote', 'kendi düellosuna oy veremez');
select throws_ok($$ select public.vote_duel((select g from ctx), tests.uid(2), tests.uid(7)) $$, 'not_member', 'gruptan olmayan oyuncu düelloya giremez');
select throws_ok($$ select public.vote_duel((select g from ctx), tests.uid(2), tests.uid(2)) $$, 'same_player', 'aynı oyuncu iki taraf olamaz');
select tests.as_user(tests.uid(4));
select lives_ok($$ select public.vote_duel((select g from ctx), tests.uid(2), tests.uid(3)) $$, 'başka üye oy verir');
select results_eq($$ select winner, loser from public.duel_results((select g from ctx)) order by winner $$,
  $$ values (tests.uid(2), tests.uid(3)), (tests.uid(3), tests.uid(2)) $$, 'sonuçlar oy verenin kim olduğunu göstermeden gelir');
select tests.as_user(tests.uid(7));
select throws_ok($$ select * from public.duel_results((select g from ctx)) $$, '42501', null, 'grup dışı sonuçları göremez');
select throws_ok($$ select public.vote_duel((select g from ctx), tests.uid(2), tests.uid(3)) $$, '42501', null, 'grup dışı oy veremez');

-- Kadro ligi
select tests.as_user(tests.uid(1));
select lives_ok($$ select public.set_fantasy_squad((select g from ctx), array[tests.uid(1), tests.uid(2)]) $$, 'üye kadrosunu seçer');
select throws_ok($$ select public.set_fantasy_squad((select g from ctx), array[tests.uid(1), tests.uid(2), tests.uid(3), tests.uid(4), tests.uid(5), tests.uid(6)]) $$,
  'squad_size', 'en fazla 5 farklı oyuncu');
select throws_ok($$ select public.set_fantasy_squad((select g from ctx), array[tests.uid(7)]) $$, 'not_member', 'kadroya grup dışı oyuncu giremez');
select tests.as_user(tests.uid(2));
select is((select players from public.fantasy_squads where group_id = (select g from ctx) and user_id = tests.uid(1)),
  array[tests.uid(1), tests.uid(2)], 'grup üyeleri kadroları görür');
-- Ayın ilk maçı başlayınca kilit
select tests.as_postgres();
update ctx set m = tests.make_match((select g from ctx), 4);
update public.matches set starts_at = greatest(date_trunc('month', now()), now() - interval '1 hour'), ends_at = now() + interval '1 hour' where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select throws_ok($$ select public.set_fantasy_squad((select g from ctx), array[tests.uid(3)]) $$, 'locked', 'ayın ilk maçı başladıktan sonra kadro değişmez');

select tests.as_user(tests.uid(2));
select lives_ok($$ select public.set_fantasy_squad((select g from ctx), array[tests.uid(3)]) $$, 'kadrosu olmayan ay ortasında kadro kurabilir');
select * from finish();
rollback;
