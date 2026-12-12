'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useData, money, all, total, wa, cairoDay, AR, num } from '@/lib/db';
import { Loader, PageHero } from '@/components/ui';
import { LuUsers } from 'react-icons/lu';
export default function Customers() {
  const [q,setQ] = useState('');
  const [rows] = useData(() => all('customers','*,repair_tickets(id,ref,brand,model,status,received_at,invoices(revenue),payments(amount))'));
  if (!rows) return <Loader/>;
  return <div className="cust-page cq"><PageHero plain icon={LuUsers} title="العملاء" sub={rows.length + ' عميل'}/><form className="cust-search" onSubmit={e=>e.preventDefault()}><input type="search" placeholder="بحث بالاسم أو الموبايل" onChange={e=>setQ(e.target.value)}/></form>
    <div className="cust-grid">{rows.filter((c:any)=>(c.full_name+' '+c.phone).includes(q)).map((c:any) => {
      const tickets = c.repair_tickets, billed = tickets.filter((t:any)=>[].concat(t.invoices||[]).length);
      const spent = total(billed.flatMap((t:any)=>[].concat(t.invoices)),'revenue'), due = spent - total(billed.flatMap((t:any)=>t.payments),'amount');
      return <section key={c.id}><details><summary><b><bdi>{c.full_name}</bdi></b> <bdi dir="ltr">{c.phone}</bdi> | <bdi>{tickets.length}</bdi> زيارة | تعامل <bdi>{money(spent)}</bdi>{due>0 && ' | عليه '+money(due)}</summary>
        <p><a href={wa(c.phone)} target="_blank" rel="noreferrer">مراسلة واتساب</a></p>
        {tickets.map((t:any) => <Link className="row" key={t.id} href={'/tickets/'+t.id}><b>{num(t)}</b><span><bdi>{t.brand} {t.model}</bdi></span><span>{AR[t.status]}</span><span>{cairoDay(t.received_at)}</span></Link>)}</details></section>; })}</div></div>;
}
