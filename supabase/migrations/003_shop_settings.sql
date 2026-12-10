create table shop_settings (
  id boolean primary key default true check (id),
  contact_name text not null check (length(trim(contact_name)) > 0),
  whatsapp text not null check (whatsapp ~ '^\+?[0-9]{8,15}$')
);
insert into shop_settings (contact_name, whatsapp) values ('محمد', '01012857997');
alter table shop_settings enable row level security;
revoke all on shop_settings from anon, authenticated;
grant select on shop_settings to anon, authenticated;
grant update (contact_name, whatsapp) on shop_settings to authenticated;
create policy anyone_read on shop_settings for select using (true);
create policy owner_update on shop_settings for update to authenticated using (has_role('owner'));
