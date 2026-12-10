-- تغيير نسبة المحل من الربح (للمالك فقط).
-- النسبة تُحفظ في profit_sharing_rules كنصيب الفني = 100 - نسبة المحل، فلا تتغير الفواتير القديمة
-- لأن كل فاتورة تحتفظ بنسبتها وقت إصدارها.
create function set_profit_split(p_shop_pct numeric, p_apply_open boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from profiles where id = auth.uid() and active and role = 'owner') then
    raise exception 'not_authorized'; end if;
  if p_shop_pct is null or p_shop_pct < 0 or p_shop_pct > 100 then
    raise exception 'bad_percentage'; end if;
  insert into profit_sharing_rules (technician_pct) values (round(100 - p_shop_pct, 2));
  -- الأجهزة المفتوحة التي لم تصدر فاتورتها: تحتفظ بنسبة يوم الاستلام إلا إذا طلبت تطبيق النسبة الجديدة عليها
  if p_apply_open then
    update repair_tickets set technician_pct = round(100 - p_shop_pct, 2)
      where status not in ('delivered','cancelled')
        and not exists(select 1 from invoices i where i.ticket_id = repair_tickets.id);
  end if;
end $$;
revoke execute on function set_profit_split(numeric, boolean) from public, anon;
grant execute on function set_profit_split(numeric, boolean) to authenticated;
