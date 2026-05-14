'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/components/dashboard/Sidebar';
import TopNav from '@/components/dashboard/TopNav';
import MobileNav from '@/components/dashboard/MobileNav';
import RealtimeNotifications from '@/components/dashboard/RealtimeNotifications';

declare global {
  interface Window {
    __fetchPatched?: boolean;
    __originalFetch?: typeof fetch;
  }
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuth, setIsAuth] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    // Simple client-side auth check
    const token = localStorage.getItem('admin_token');
    if (!token && pathname?.startsWith('/dashboard')) {
      router.replace('/login');
    } else {
      setIsAuth(true);

      // Global Fetch Interceptor for Auth
      if (typeof window !== 'undefined' && !window.__fetchPatched) {
        window.__originalFetch = window.fetch;
        window.fetch = async (...args) => {
          let [resource, config] = args;
          
          if (typeof resource === 'string' && resource.includes('/api/')) {
            config = config || {};
            config.headers = {
              ...config.headers,
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json'
            };
            
            const res = await window.__originalFetch!(resource, config);
            if (res.status === 401) {
              localStorage.removeItem('admin_token');
              localStorage.removeItem('admin_user');
              window.location.href = '/login';
            }
            return res;
          }
          return window.__originalFetch!(resource, config);
        };
        window.__fetchPatched = true;
      }
    }
  }, [pathname, router]);

  // Scale down dashboard to 12px base (75% scale)
  useEffect(() => {
    if (isAuth) {
      document.documentElement.style.fontSize = '12px';
    }
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [isAuth]);

  if (!isAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <span className="material-symbols-outlined text-4xl text-primary animate-spin">refresh</span>
      </div>
    );
  }

  return (
    <div className="bg-surface text-on-background font-body antialiased min-h-screen">
      <div className="print:hidden">
        <TopNav onMenuClick={() => setIsDrawerOpen(true)} />
        <MobileNav isDrawerOpen={isDrawerOpen} setIsDrawerOpen={setIsDrawerOpen} />
      </div>
      <div className="flex pt-16 print:pt-0">
        <div className="print:hidden">
          <Sidebar />
        </div>
        <main className="flex-grow p-4 lg:p-6 xl:p-8 bg-surface relative print:p-0 print:m-0 print:bg-white pb-20 md:pb-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
          <RealtimeNotifications />
        </main>
      </div>
    </div>
  );
}
