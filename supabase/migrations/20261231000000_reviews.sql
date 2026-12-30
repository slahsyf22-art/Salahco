-- Ratings: a customer rates their own completed request once; public sees only admin-approved ones.
create table public.reviews (
  request_id uuid primary key references public.service_requests(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  comment text check (char_length(comment) <= 300),
  name text not null check (char_length(name) <= 30),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert (request_id, stars, comment, name) on public.reviews to authenticated;
grant update (approved) on public.reviews to authenticated;
create policy "public sees approved" on public.reviews for select to anon using (approved);
create policy "approved, own or admin" on public.reviews for select to authenticated using (
  approved or (select private.is_admin())
  or exists (select 1 from public.service_requests r where r.id = request_id and r.customer_id = (select auth.uid())));
create policy "rate own completed request" on public.reviews for insert to authenticated with check (
  exists (select 1 from public.service_requests r where r.id = request_id
          and r.customer_id = (select auth.uid()) and r.status = 'completed'));
create policy "admin approves" on public.reviews for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
