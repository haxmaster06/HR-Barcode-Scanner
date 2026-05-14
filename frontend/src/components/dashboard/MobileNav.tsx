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
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-[60] bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.05)]">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 min-w-[64px] py-1 transition-all ${
                isActive ? 'text-indigo-600' : 'text-slate-400'
              }`}
            >
              <div className={`relative px-4 py-1 rounded-full transition-all ${
                isActive ? 'bg-indigo-50' : ''
              }`}>
                <span className="material-symbols-outlined text-[22px]">
                  {item.icon}
                </span>
                {isActive && (
                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse" />
                )}
              </div>
              <span className={`text-[10px] font-bold tracking-tight ${
                isActive ? 'text-indigo-700' : 'text-slate-500'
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
          className={`absolute top-0 left-0 bottom-0 w-[280px] bg-white shadow-2xl transition-transform duration-300 ease-out flex flex-col ${
            isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/logo-hbm-bulat.png" alt="Logo" className="w-8 h-8" />
              <div>
                <h2 className="text-sm font-black text-slate-800 tracking-tight">HBM RECRUIT</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Admin Panel</p>
              </div>
            </div>
            <button 
              onClick={() => setIsDrawerOpen(false)}
              className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-600 active:scale-95 transition-all"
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
                      ? 'bg-indigo-50 text-indigo-700 font-bold' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[20px] ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}>
                    {item.icon}
                  </span>
                  <span className="text-sm">{item.label}</span>
                  {isActive && <div className="ml-auto w-1.5 h-1.5 bg-indigo-600 rounded-full" />}
                </Link>
              );
            })}
            
            <div className="pt-4 mt-4 border-t border-slate-100">
              <Link
                href="/dashboard/audit-logs"
                onClick={() => setIsDrawerOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-2 transition-all ${
                  pathname.startsWith('/dashboard/audit-logs') 
                    ? 'bg-indigo-50 text-indigo-700 font-bold' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className={`material-symbols-outlined text-[20px] ${pathname.startsWith('/dashboard/audit-logs') ? 'text-indigo-600' : 'text-slate-400'}`}>monitor_heart</span>
                <span className="text-sm">Audit Log</span>
                {pathname.startsWith('/dashboard/audit-logs') && <div className="ml-auto w-1.5 h-1.5 bg-indigo-600 rounded-full" />}
              </Link>
              <Link
                href="/dashboard/campaigns/?create=true"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold shadow-lg shadow-indigo-100 mb-2"
              >
                <span className="material-symbols-outlined text-[20px]">add_circle</span>
                <span className="text-sm">Buat Kampanye</span>
              </Link>
              <Link
                href="/dashboard/settings"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-50"
              >
                <span className="material-symbols-outlined text-[20px] text-slate-400">settings</span>
                <span className="text-sm">Pengaturan</span>
              </Link>
            </div>
          </div>

          {/* Footer / Logout */}
          <div className="p-4 border-t border-slate-100">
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
