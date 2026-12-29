-- Lets an assigned, active technician move his own job forward one step. Changes nothing else.
create or replace function public.tech_advance(p_request uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.service_requests r set status = p_status
  from public.technicians t
  where r.id = p_request and t.id = r.technician_id
    and t.profile_id = auth.uid() and t.is_available is not false
    and (r.status, p_status) in (('assigned','accepted'),('accepted','on_the_way'),
                                 ('on_the_way','in_progress'),('in_progress','completed'));
  if not found then raise exception 'not allowed'; end if;
end $$;
revoke all on function public.tech_advance(uuid, text) from public, anon;
grant execute on function public.tech_advance(uuid, text) to authenticated;
