'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';

interface NavItem {
  label: string;
  href: string;
  icon: string;
}

interface MobileNavProps {
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
}

const navItems: NavItem[] = [
  { label: 'Beranda', href: '/dashboard', icon: 'dashboard' },
  { label: 'Kampanye', href: '/dashboard/campaigns', icon: 'campaign' },
  { label: 'Pelamar', href: '/dashboard/applicants', icon: 'person_search' },
  { label: 'Template', href: '/dashboard/templates', icon: 'description' },
  { label: 'Master', href: '/dashboard/master-data', icon: 'database' },
];

export default function MobileNav({ isDrawerOpen, setIsDrawerOpen }: MobileNavProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <>
      {/* Bottom Navigation Bar (Mobile Only) */}
      {/* z-30: harus di atas konten halaman, tapi DI BAWAH modal/bottom-sheet/bar
          aksi (z-40..z-50) — kalau lebih tinggi, tombol-tombolnya tertimbun navbar. */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface-container-lowest border-t border-outline-variant/25 px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.05)]">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 min-w-[64px] py-1 transition-all ${
                isActive ? 'text-primary' : 'text-outline-variant'
              }`}
            >
              <div className={`relative px-4 py-1 rounded-full transition-all ${
                isActive ? 'bg-primary/10' : ''
              }`}>
                <span className="material-symbols-outlined text-[22px]">
                  {item.icon}
                </span>
                {isActive && (
                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
                )}
              </div>
              <span className={`text-[10px] font-bold tracking-tight ${
                isActive ? 'text-primary' : 'text-on-surface-variant'
              }`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Drawer Overlay (Mobile Only) */}
      <div 
        className={`md:hidden fixed inset-0 z-[100] transition-all duration-300 ${
          isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Backdrop */}
        <div 
          className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setIsDrawerOpen(false)}
        />
        
        {/* Drawer Content */}
        <aside 
          className={`absolute top-0 left-0 bottom-0 w-[280px] bg-surface-container-lowest shadow-2xl transition-transform duration-300 ease-out flex flex-col ${
            isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Header */}
          <div className="p-6 border-b border-outline-variant/15 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/logo-hbm-bulat.png" alt="Logo" className="w-8 h-8" />
              <div>
                <h2 className="text-sm font-black text-on-surface tracking-tight">HBM RECRUIT</h2>
                <p className="text-[10px] font-bold text-outline-variant uppercase tracking-widest">Admin Panel</p>
              </div>
            </div>
            <button 
              onClick={() => setIsDrawerOpen(false)}
              className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center text-outline-variant hover:text-on-surface-variant active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          {/* Menu Items */}
          <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsDrawerOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    isActive 
                      ? 'bg-primary/10 text-primary font-bold' 
                      : 'text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[20px] ${isActive ? 'text-primary' : 'text-outline-variant'}`}>
                    {item.icon}
                  </span>
                  <span className="text-sm">{item.label}</span>
                  {isActive && <div className="ml-auto w-1.5 h-1.5 bg-primary rounded-full" />}
                </Link>
              );
            })}
            
            <div className="pt-4 mt-4 border-t border-outline-variant/15">
              <Link
                href="/dashboard/message-templates"
                onClick={() => setIsDrawerOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-2 transition-all ${
                  pathname.startsWith('/dashboard/message-templates')
                    ? 'bg-primary/10 text-primary font-bold'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                <span className={`material-symbols-outlined text-[20px] ${pathname.startsWith('/dashboard/message-templates') ? 'text-primary' : 'text-outline-variant'}`}>forum</span>
                <span className="text-sm">Template Pesan</span>
                {pathname.startsWith('/dashboard/message-templates') && <div className="ml-auto w-1.5 h-1.5 bg-primary rounded-full" />}
              </Link>
              <Link
                href="/dashboard/audit-logs"
                onClick={() => setIsDrawerOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-2 transition-all ${
                  pathname.startsWith('/dashboard/audit-logs') 
                    ? 'bg-primary/10 text-primary font-bold' 
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                <span className={`material-symbols-outlined text-[20px] ${pathname.startsWith('/dashboard/audit-logs') ? 'text-primary' : 'text-outline-variant'}`}>monitor_heart</span>
                <span className="text-sm">Audit Log</span>
                {pathname.startsWith('/dashboard/audit-logs') && <div className="ml-auto w-1.5 h-1.5 bg-primary rounded-full" />}
              </Link>
              <Link
                href="/dashboard/campaigns/?create=true"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-dim text-white font-bold shadow-lg shadow-primary/10 mb-2"
              >
                <span className="material-symbols-outlined text-[20px]">add_circle</span>
                <span className="text-sm">Buat Kampanye</span>
              </Link>
              <Link
                href="/dashboard/settings"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-on-surface-variant hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-[20px] text-outline-variant">settings</span>
                <span className="text-sm">Pengaturan</span>
              </Link>
            </div>
          </div>

          {/* Footer / Logout */}
          <div className="p-4 border-t border-outline-variant/15">
            <button 
              onClick={() => {
                // Logout logic here or redirect to logout
                window.location.href = '/login';
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-600 hover:bg-rose-50 transition-all font-bold"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
              <span className="text-sm">Keluar Sesi</span>
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
