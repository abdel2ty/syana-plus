import { useEffect, useState } from 'react';
import { db } from './db';
export function useShop() {
  const [shop,set] = useState({ contact_name: 'محمد', whatsapp: '01012857997' });
  useEffect(() => { db.from('shop_settings').select('contact_name,whatsapp').single().then(({data}) => data && set(data)); }, []);
  return shop;
}
