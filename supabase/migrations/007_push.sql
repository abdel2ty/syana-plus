-- Admin notifications that arrive while the app is closed.
create extension if not exists pg_net;

create table push_subs (
  endpoint text primary key, p256dh text not null, auth text not null,
  user_id uuid not null default auth.uid(), created_at timestamptz not null default now());
alter table push_subs enable row level security;
create policy push_own on push_subs for all
  using (is_staff() and user_id = auth.uid()) with check (is_staff() and user_id = auth.uid());
grant select, insert, update on push_subs to authenticated;

-- No policies on purpose: nobody can read the secret through the API.
create table push_config (id boolean primary key default true check (id), url text not null, secret text not null);
alter table push_config enable row level security;

create function push_on_decision() returns trigger language plpgsql security definer set search_path = public as $$
declare c push_config; subs jsonb; device text;
begin
  select * into c from push_config;
  select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) into subs
    from push_subs s join profiles p on p.id = s.user_id and p.active;
  if c.url is null or subs is null then return new; end if;
  select brand || ' ' || model into device from repair_tickets where id = new.ticket_id;
  perform net.http_post(url := c.url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', c.secret),
    body := jsonb_build_object('subs', subs, 'tag', new.id, 'data', '/tickets/' || new.ticket_id,
      'title', case when new.status::text = 'approved' then 'العميل وافق على السعر' else 'العميل رفض السعر' end,
      'body', device || ' · ' || new.amount || ' ج.م'));
  return new;
exception when others then return new; -- a notification problem must never block the customer's answer
end $$;

create trigger t_quote_push after update of status on quotations for each row
  when (old.status::text = 'pending' and new.status::text in ('approved', 'rejected'))
  execute function push_on_decision();
