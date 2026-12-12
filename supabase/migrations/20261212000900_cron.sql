-- Zamanlanmış işler. Bulutta Vault'a iki gizli değer eklenmeli (README):
--   project_url       → https://<proje>.supabase.co
--   service_role_key  → servis anahtarı
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public._call_function(p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare
  url text;
  key text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into key from vault.decrypted_secrets where name = 'service_role_key';
  if url is null or key is null then
    raise warning '_call_function(%): project_url/service_role_key Vault''ta yok', p_name;
    return;
  end if;
  perform net.http_post(
    url := url || '/functions/v1/' || p_name,
    headers := jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json'),
    body := '{}'::jsonb
  );
end $$;
revoke execute on function public._call_function(text) from public, anon, authenticated;

select cron.schedule('finalize-matches', '*/10 * * * *', $$select public._call_function('finalize-matches')$$);
