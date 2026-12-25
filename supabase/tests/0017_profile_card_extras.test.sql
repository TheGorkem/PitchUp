begin;
select plan(6);

insert into auth.users (id, email) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'p1@t.test'), ('aaaaaaaa-0000-0000-0000-00000000000b', 'p2@t.test');
insert into public.profiles (id, display_name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Bir'), ('aaaaaaaa-0000-0000-0000-00000000000b', 'İki');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select lives_ok($$ update public.profiles set nickname = 'Kartal', shirt_number = 9 where id = auth.uid() $$, 'kendi lakap ve numaramı kaydederim');
select throws_ok($$ update public.profiles set shirt_number = 100 where id = auth.uid() $$, '23514', null, 'numara 1–99 dışında olamaz');
select throws_ok($$ update public.profiles set nickname = repeat('x', 21) where id = auth.uid() $$, '23514', null, 'lakap 20 karakteri geçemez');

select lives_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('avatars', 'aaaaaaaa-0000-0000-0000-00000000000a/a.jpg', 'aaaaaaaa-0000-0000-0000-00000000000a') $$, 'kendi klasörüme fotoğraf yüklerim');
select throws_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('avatars', 'aaaaaaaa-0000-0000-0000-00000000000b/a.jpg', 'aaaaaaaa-0000-0000-0000-00000000000a') $$, '42501', null, 'başkasının klasörüne yükleyemem');

reset role;
select is((select public from storage.buckets where id = 'avatars'), true, 'fotoğraflar herkese açık okunur');

select * from finish();
rollback;
