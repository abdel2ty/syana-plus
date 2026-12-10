-- صيانة بلس: core schema. Money is EGP numeric(12,2); timestamps are timestamptz (UTC).
begin;

create type app_role as enum ('owner','receptionist','technician','accountant','inventory');
create type repair_status as enum ('received','diagnosing','awaiting_approval','queued',
  'awaiting_parts','in_progress','testing','ready','delivered','cancelled');

create table profiles (
  id uuid primary key references auth.users,
  full_name text not null,
  role app_role not null,
  active boolean not null default true
);

create function has_role(variadic r app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and active
                and (role = 'owner' or role = any(r))) $$;
create function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and active) $$;
create function require_role(variadic r app_role[]) returns void
language plpgsql set search_path = public as $$
begin if not has_role(variadic r) then raise exception 'not_authorized'; end if; end $$;

create table profit_sharing_rules (
  id uuid primary key default gen_random_uuid(),
  technician_pct numeric(5,2) not null check (technician_pct between 0 and 100),
  created_at timestamptz not null default now()
);
insert into profit_sharing_rules (technician_pct) values (50);

create table customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null unique check (phone ~ '^\+?[0-9]{8,15}$'),
  email text, notes text,
  created_at timestamptz not null default now()
);

create sequence ticket_no;
create table repair_tickets (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'SP-' || lpad(nextval('ticket_no')::text, 6, '0'),
  tracking_token uuid not null default gen_random_uuid(),
  customer_id uuid not null references customers,
  parent_ticket_id uuid references repair_tickets, -- warranty / repeat repair
  brand text not null, model text not null, imei text,
  complaint text not null, condition_in text, accessories text,
  technician_id uuid references profiles,
  priority smallint not null default 2 check (priority between 1 and 3),
  status repair_status not null default 'received',
  technician_pct numeric(5,2) not null default 50, -- snapshot, set by trigger
  received_at timestamptz not null default now(),
  expected_at timestamptz
);
create index on repair_tickets (status, priority, received_at);
create index on repair_tickets (customer_id);

create table status_history (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references repair_tickets,
  from_status repair_status, to_status repair_status not null,
  note text, changed_by uuid, changed_at timestamptz not null default now()
);

create function ticket_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.status := 'received';
  select technician_pct into new.technician_pct
    from profit_sharing_rules order by created_at desc limit 1;
  return new;
end $$;
create trigger t_bi before insert on repair_tickets for each row execute function ticket_before_insert();
create function ticket_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into status_history(ticket_id, to_status, changed_by) values (new.id, new.status, auth.uid());
  return new;
end $$;
create trigger t_ai after insert on repair_tickets for each row execute function ticket_after_insert();

create table quotations (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references repair_tickets,
  version int not null,
  amount numeric(12,2) not null check (amount >= 0), -- final, after discount
  discount numeric(12,2) not null default 0 check (discount >= 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reject_reason text, decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (ticket_id, version)
);

create table parts (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique, name text not null,
  min_qty int not null default 0 check (min_qty >= 0),
  qty int not null default 0 check (qty >= 0),
  avg_cost numeric(12,2) not null default 0 check (avg_cost >= 0)
);
create table stock_movements (
  id uuid primary key default gen_random_uuid(),
  part_id uuid not null references parts,
  ticket_id uuid references repair_tickets,
  kind text not null check (kind in ('purchase','consume','return','damage','loss')),
  qty int not null check (qty <> 0), -- signed
  unit_cost numeric(12,2) not null check (unit_cost >= 0),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now()
);
create table ticket_costs (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references repair_tickets,
  description text not null,
  amount numeric(12,2) not null check (amount <> 0), -- negative = reversal
  created_at timestamptz not null default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references repair_tickets,
  revenue numeric(12,2) not null check (revenue >= 0),
  direct_cost numeric(12,2) not null,
  profit numeric(12,2) not null,
  technician_pct numeric(5,2) not null,
  technician_share numeric(12,2) not null,
  shop_share numeric(12,2) not null,
  finalized_at timestamptz not null default now(),
  check (profit = revenue - direct_cost),
  check (technician_share + shop_share = profit)
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references repair_tickets,
  amount numeric(12,2) not null check (amount <> 0), -- negative = refund
  method text not null check (method in ('cash','card','wallet','transfer')),
  idempotency_key uuid not null unique,
  created_by uuid, created_at timestamptz not null default now()
);
create table settlements ( -- money actually handed to the technician
  id uuid primary key default gen_random_uuid(),
  technician_id uuid not null references profiles,
  amount numeric(12,2) not null check (amount <> 0),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now()
);

create table status_transitions (f repair_status, t repair_status, primary key (f,t));
insert into status_transitions values
 ('received','diagnosing'),('diagnosing','awaiting_approval'),('awaiting_approval','queued'),
 ('queued','awaiting_parts'),('awaiting_parts','queued'),('queued','in_progress'),
 ('in_progress','awaiting_parts'),('in_progress','awaiting_approval'),('in_progress','testing'),
 ('testing','in_progress'),('testing','ready'),('ready','delivered'),
 ('received','cancelled'),('diagnosing','cancelled'),('awaiting_approval','cancelled'),
 ('queued','cancelled'),('awaiting_parts','cancelled');

create function change_status(p_ticket uuid, p_to repair_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare tk repair_tickets;
begin
  perform require_role('receptionist','technician');
  select * into strict tk from repair_tickets where id = p_ticket for update;
  if not exists(select 1 from status_transitions x where x.f = tk.status and x.t = p_to) then
    raise exception 'invalid_transition'; end if;
  if p_to in ('queued','in_progress') and coalesce((select status from quotations
       where ticket_id = p_ticket order by version desc limit 1),'none') <> 'approved' then
    raise exception 'quotation_not_approved'; end if;
  if p_to = 'delivered' and not exists(select 1 from invoices where ticket_id = p_ticket) then
    raise exception 'invoice_required'; end if;
  update repair_tickets set status = p_to where id = p_ticket;
  insert into status_history(ticket_id, from_status, to_status, note, changed_by)
    values (p_ticket, tk.status, p_to, p_note, auth.uid());
end $$;
-- Staff decision (p_token null) or customer decision from the portal.
create function decide_quote(p_quote uuid, p_approve boolean, p_reason text default null, p_token uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare tk repair_tickets; q quotations;
begin
  select r.* into strict tk from repair_tickets r join quotations x on x.ticket_id = r.id
    where x.id = p_quote for update of r;
  if p_token is null then perform require_role('receptionist');
  elsif p_token <> tk.tracking_token then raise exception 'not_authorized'; end if;
  select * into q from quotations where id = p_quote;
  if p_approve is null or q.status <> 'pending' or tk.status <> 'awaiting_approval'
     or q.version <> (select max(version) from quotations where ticket_id = tk.id) then
    raise exception 'quotation_not_open'; end if;
  update quotations set status = case when p_approve then 'approved' else 'rejected' end,
    reject_reason = p_reason, decided_at = now() where id = p_quote;
end $$;

create function move_stock(p_part uuid, p_kind text, p_qty int, p_key uuid,
  p_unit_cost numeric default null, p_ticket uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare p parts; delta int; cost numeric; used int;
begin
  perform require_role('inventory','technician');
  if p_qty is null or p_qty <= 0 then raise exception 'bad_quantity'; end if;
  if p_ticket is not null then
    perform 1 from repair_tickets where id = p_ticket for update;
    if exists(select 1 from invoices where ticket_id = p_ticket) then raise exception 'ticket_invoiced'; end if;
  end if;
  select * into strict p from parts where id = p_part for update;
  if exists(select 1 from stock_movements where idempotency_key = p_key) then return; end if;
  if p_kind in ('consume','return') and p_ticket is null then raise exception 'ticket_required'; end if;
  if p_kind not in ('consume','return') and p_ticket is not null then raise exception 'ticket_not_allowed'; end if;
  delta := case when p_kind in ('purchase','return') then p_qty else -p_qty end;
  cost := p.avg_cost;
  if p_kind = 'purchase' then
    if p_unit_cost is null then raise exception 'cost_required'; end if;
    cost := p_unit_cost;
  elsif p_kind = 'return' then
    select -coalesce(sum(qty),0), sum(qty*unit_cost)/nullif(sum(qty),0) into used, cost
      from stock_movements where ticket_id = p_ticket and part_id = p_part;
    if p_qty > used then raise exception 'return_exceeds_consumed'; end if;
  end if;
  insert into stock_movements(part_id,ticket_id,kind,qty,unit_cost,idempotency_key)
    values (p_part,p_ticket,p_kind,delta,round(cost,2),p_key);
  update parts set qty = qty + delta,
    avg_cost = case when delta > 0 then round((qty*avg_cost + delta*cost)/(qty+delta),2) else avg_cost end
    where id = p_part;
end $$;

-- Distributable profit = revenue - direct costs. No rent, no other expenses.
create function finalize_invoice(p_ticket uuid) returns invoices
language plpgsql security definer set search_path = public as $$
declare t repair_tickets; q quotations; c numeric(12,2); s numeric(12,2); inv invoices;
begin
  perform require_role('accountant','receptionist');
  select * into strict t from repair_tickets where id = p_ticket for update;
  select * into inv from invoices where ticket_id = p_ticket;
  if found then return inv; end if;
  if t.status <> 'ready' then raise exception 'not_ready'; end if;
  select * into q from quotations where ticket_id = p_ticket order by version desc limit 1;
  if q.status is distinct from 'approved' then raise exception 'quotation_not_approved'; end if;
  select coalesce((select sum(-qty*unit_cost) from stock_movements where ticket_id = p_ticket),0)
       + coalesce((select sum(amount) from ticket_costs where ticket_id = p_ticket),0) into c;
  s := round((q.amount - c) * t.technician_pct / 100, 2);
  insert into invoices(ticket_id,revenue,direct_cost,profit,technician_pct,technician_share,shop_share)
    values (p_ticket, q.amount, c, q.amount - c, t.technician_pct, s, q.amount - c - s)
    returning * into inv;
  return inv;
end $$;

create function record_payment(p_ticket uuid, p_amount numeric, p_method text, p_key uuid)
returns void language plpgsql security definer set search_path = public as $$
declare due numeric; paid numeric; old payments;
begin
  perform require_role('accountant','receptionist');
  perform 1 from repair_tickets where id = p_ticket for update;
  select * into old from payments where idempotency_key = p_key;
  if found then
    if old.ticket_id <> p_ticket or old.amount <> p_amount then raise exception 'key_reused'; end if;
    return;
  end if;
  select coalesce((select revenue from invoices where ticket_id = p_ticket),
    (select case when status='approved' then amount end from quotations
      where ticket_id = p_ticket order by version desc limit 1), 0) into due;
  select coalesce(sum(amount),0) into paid from payments where ticket_id = p_ticket;
  if p_amount > 0 and paid + p_amount > due then raise exception 'overpayment'; end if;
  if paid + p_amount < 0 then raise exception 'refund_exceeds_paid'; end if;
  insert into payments(ticket_id,amount,method,idempotency_key,created_by)
    values (p_ticket,p_amount,p_method,p_key,auth.uid());
end $$;

-- Public portal: needs BOTH the reference and the secret token (from the customer's link/QR).
create function track_repair(p_ref text, p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('ref',t.ref,'device',t.brand||' '||t.model,'status',t.status,
    'received_at',t.received_at,'expected_at',t.expected_at,
    'quotation',(select json_build_object('id',id,'amount',amount,'status',status)
       from quotations where ticket_id=t.id order by version desc limit 1),
    'paid',(select coalesce(sum(amount),0) from payments where ticket_id=t.id),
    'timeline',(select json_agg(json_build_object('status',to_status,'at',changed_at) order by id)
       from status_history where ticket_id=t.id))
  from repair_tickets t where t.ref=p_ref and t.tracking_token=p_token $$;

-- Access control: deny by default, then grant the minimum.
do $$ declare r text; begin
  foreach r in array array['profiles','profit_sharing_rules','customers','repair_tickets','status_history',
    'quotations','parts','stock_movements','ticket_costs','invoices','payments','settlements','status_transitions']
  loop
    execute format('alter table %I enable row level security', r);
    execute format('revoke all on %I from anon, authenticated', r);
    execute format('grant select on %I to authenticated', r);
  end loop;
  foreach r in array array['profiles','customers','repair_tickets','status_history','quotations','parts','status_transitions']
  loop execute format('create policy staff_read on %I for select using (is_staff())', r); end loop;
  foreach r in array array['profit_sharing_rules','stock_movements','ticket_costs','invoices','payments','settlements']
  loop execute format('create policy finance_read on %I for select using (has_role(''accountant''))', r); end loop;
end $$;

grant insert, update on customers to authenticated;
create policy c_ins on customers for insert with check (has_role('receptionist'));
create policy c_upd on customers for update using (has_role('receptionist'));
grant insert (customer_id,parent_ticket_id,brand,model,imei,complaint,condition_in,accessories,technician_id,priority,expected_at),
      update (technician_id,priority,expected_at) on repair_tickets to authenticated;
grant usage on sequence ticket_no to authenticated;
create policy t_ins on repair_tickets for insert with check (has_role('receptionist'));
create policy t_upd on repair_tickets for update using (has_role('receptionist','technician'));
grant insert (ticket_id,version,amount,discount) on quotations to authenticated;
create policy q_ins on quotations for insert with check (has_role('receptionist','technician'));
grant insert (sku,name,min_qty), update (name,min_qty) on parts to authenticated;
create policy p_ins on parts for insert with check (has_role('inventory'));
create policy p_upd on parts for update using (has_role('inventory'));

grant insert (technician_id,amount,idempotency_key) on settlements to authenticated;
create policy s_ins on settlements for insert with check (has_role('accountant'));

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function track_repair(text,uuid) to anon;
grant execute on function decide_quote(uuid,boolean,text,uuid) to anon;
commit;
