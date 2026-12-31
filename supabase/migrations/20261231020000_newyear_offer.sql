-- New Year offer: free receiver software update, first 200 customers, 1-31 January 2027 (Cairo).
create table public.offer_claims (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  phone text not null unique check (phone ~ '^01[0125][0-9]{8}$'),
  address text not null default '' check (char_length(address) <= 200),
  place text not null check (place in ('home','shop')),
  status text not null default 'new' check (status in ('new','done','cancelled')),
  created_at timestamptz not null default now()
);
alter table public.offer_claims enable row level security;
revoke all on public.offer_claims from anon, authenticated;
grant select on public.offer_claims to authenticated;
grant update (status) on public.offer_claims to authenticated;
create policy "admin reads" on public.offer_claims for select to authenticated using ((select private.is_admin()));
create policy "admin updates" on public.offer_claims for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create function private.offer_state() returns text language sql stable set search_path = '' as $$
  select case when now() < timestamptz '2027-01-01 00:00+02' then 'soon'
              when now() < timestamptz '2027-02-01 00:00+02' then 'open'
              else 'ended' end
$$;

create function public.offer_stats() returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('total', 200,
    'taken', count(*) filter (where status <> 'cancelled'),
    'done', count(*) filter (where status = 'done'),
    'state', private.offer_state())
  from public.offer_claims
$$;

create function public.offer_claim(p_name text, p_phone text, p_address text, p_place text)
returns text language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if private.offer_state() <> 'open' then return private.offer_state(); end if;
  perform pg_advisory_xact_lock(hashtext('offer_claims'));
  if exists (select 1 from public.offer_claims where phone = p_phone and status <> 'cancelled') then return 'already'; end if;
  select count(*) into n from public.offer_claims where status <> 'cancelled';
  if n >= 200 then return 'full'; end if;
  insert into public.offer_claims (name, phone, address, place)
  values (trim(p_name), p_phone, trim(coalesce(p_address, '')), p_place)
  on conflict (phone) do update set name = excluded.name, address = excluded.address, place = excluded.place, status = 'new', created_at = now();
  return 'ok';
end $$;

revoke all on function public.offer_stats() from public;
revoke all on function public.offer_claim(text, text, text, text) from public;
grant execute on function public.offer_stats() to anon, authenticated;
grant execute on function public.offer_claim(text, text, text, text) to anon, authenticated;
