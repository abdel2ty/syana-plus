-- Before / after photos per device. Photos are NOT stored here: only https links (for example from Cloudinary) are saved.
alter table repair_tickets
  add column photo_before text, add column photo_after text, add column work_done text,
  add column show_in_gallery boolean not null default false;
alter table repair_tickets add constraint photo_links_https check (
  (photo_before is null or photo_before ~* '^https://') and (photo_after is null or photo_after ~* '^https://'));
grant insert (photo_before, photo_after, work_done, show_in_gallery), update (photo_before, photo_after, work_done, show_in_gallery) on repair_tickets to authenticated;

-- Public list for customers: only the device model, the two photos and what was done. No names, phones, IMEI or prices.
create function public_gallery() returns table(id uuid, device text, before_url text, after_url text, work text, done_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.brand||' '||t.model, t.photo_before, t.photo_after, t.work_done,
    coalesce((select max(h.changed_at) from status_history h where h.ticket_id = t.id and h.to_status = 'delivered'), t.received_at)
  from repair_tickets t
  where t.show_in_gallery and t.photo_before is not null and t.photo_after is not null and t.status in ('ready','delivered')
  order by 6 desc limit 30 $$;
revoke execute on function public_gallery() from public;
grant execute on function public_gallery() to anon, authenticated;
