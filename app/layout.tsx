import './globals.css';
import Shell from '@/components/Shell';
export const metadata = { title: 'صيانة بلس', description: 'تابع حالة جهازك ودورك في الطابور', icons: { icon: [{ url: '/favicon.png?v=2', sizes: '48x48' }, { url: '/icon-192.png?v=2', sizes: '192x192' }], apple: '/apple-touch-icon.png?v=2' }, appleWebApp: { capable: true, title: 'صيانة بلس', statusBarStyle: 'default' as const } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#135e86' };
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="ar" dir="rtl"><body><Shell>{children}</Shell></body></html>;
}
