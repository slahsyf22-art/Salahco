-- Visitor feedback without an order. Hidden until an admin approves it.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  stars int not null check (stars between 1 and 5),
  comment text not null check (char_length(comment) between 1 and 300),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to anon, authenticated;
grant insert (name, stars, comment) on public.feedback to anon, authenticated;
grant update (approved) on public.feedback to authenticated;
create policy "anyone can send" on public.feedback for insert to anon, authenticated with check (not approved);
create policy "public sees approved" on public.feedback for select to anon using (approved);
create policy "approved or admin" on public.feedback for select to authenticated using (approved or (select private.is_admin()));
create policy "admin approves" on public.feedback for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
