alter table repair_tickets add column public_work text;
grant insert (public_work), update (public_work) on repair_tickets to authenticated;
-- Public list: no names, phones, IMEI or internal notes.
create function public_queue() returns table(ref text, device text, work text, status repair_status,
  received_at timestamptz, price numeric, turn bigint)
language sql stable security definer set search_path = public as $$
  select t.ref, t.brand||' '||t.model, t.public_work, t.status, t.received_at,
    (select q.amount from quotations q where q.ticket_id = t.id order by q.version desc limit 1),
    case when t.status <> 'ready' then
      row_number() over (partition by t.status = 'ready' order by t.priority, t.received_at) end
  from repair_tickets t where t.status not in ('delivered','cancelled')
  order by t.status = 'ready', t.priority, t.received_at $$;
revoke execute on function public_queue() from public;
grant execute on function public_queue() to anon, authenticated;
