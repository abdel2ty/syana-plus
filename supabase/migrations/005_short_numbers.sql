-- Short receipt number: smallest number not used by a device still in the shop.
begin;
alter table repair_tickets add column no int;
update repair_tickets set no = substr(ref,4)::int;
update repair_tickets t set no = x.n from (select id, row_number() over (order by received_at) n
  from repair_tickets where status not in ('delivered','cancelled')) x where x.id = t.id;
create unique index on repair_tickets (no) where status not in ('delivered','cancelled');

create function ticket_short_no() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('ticket_short_no'));
  select min(g) into new.no from generate_series(1, (select count(*) + 1 from repair_tickets)::int) g
    where not exists (select 1 from repair_tickets where no = g and status not in ('delivered','cancelled'));
  return new;
end $$;
create trigger t_bi_no before insert on repair_tickets for each row execute function ticket_short_no();

drop function public_queue();
create function public_queue() returns table(ref text, no int, device text, work text, status repair_status,
  received_at timestamptz, price numeric, turn bigint)
language sql stable security definer set search_path = public as $$
  select t.ref, t.no, t.brand||' '||t.model, t.public_work, t.status, t.received_at,
    (select q.amount from quotations q where q.ticket_id = t.id order by q.version desc limit 1),
    case when t.status <> 'ready' then
      row_number() over (partition by t.status = 'ready' order by t.priority, t.received_at) end
  from repair_tickets t where t.status not in ('delivered','cancelled')
  order by t.status = 'ready', t.priority, t.received_at $$;
revoke execute on function public_queue() from public;
grant execute on function public_queue() to anon, authenticated;

create or replace function track_repair(p_ref text, p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('ref',t.ref,'no',t.no,'device',t.brand||' '||t.model,'status',t.status,
    'received_at',t.received_at,'expected_at',t.expected_at,
    'quotation',(select json_build_object('id',id,'amount',amount,'status',status)
       from quotations where ticket_id=t.id order by version desc limit 1),
    'paid',(select coalesce(sum(amount),0) from payments where ticket_id=t.id),
    'timeline',(select json_agg(json_build_object('status',to_status,'at',changed_at) order by id)
       from status_history where ticket_id=t.id))
  from repair_tickets t where t.ref=p_ref and t.tracking_token=p_token $$;
commit;
