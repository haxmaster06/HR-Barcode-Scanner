'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';

const navItems = [
  { icon: 'grid_view', label: 'Beranda', path: '/dashboard' },
  { icon: 'qr_code_scanner', label: 'Kampanye', path: '/dashboard/campaigns' },
  { icon: 'groups', label: 'Pelamar', path: '/dashboard/applicants' },
  { icon: 'description', label: 'Template', path: '/dashboard/templates' },
  { icon: 'database', label: 'Master Data', path: '/dashboard/master-data' },
  { icon: 'monitor_heart', label: 'Audit Log', path: '/dashboard/audit-logs' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('sidebar_minimized');
    if (saved === 'true') {
      setIsMinimized(true);
    }
  }, []);

  const toggleMinimize = () => {
    const newState = !isMinimized;
    setIsMinimized(newState);
    localStorage.setItem('sidebar_minimized', String(newState));
  };

  return (
    <aside className={`hidden md:flex flex-col h-[calc(100vh-64px)] transition-all duration-300 ease-in-out border-r border-outline-variant/30 bg-surface-container-lowest p-4 gap-2 sticky top-16 pt-6 relative ${isMinimized ? 'w-20 items-center' : 'w-64'}`}>
      
      {/* Toggle Button */}
      <button 
        onClick={toggleMinimize}
        className="absolute -right-4 top-6 bg-surface-container-high border border-outline-variant/30 text-outline-variant hover:text-primary rounded-full p-1 shadow-sm transition-colors z-10 hidden md:block"
        title={isMinimized ? "Perbesar Sidebar" : "Perkecil Sidebar"}
      >
        <span className="material-symbols-outlined text-[16px]">
          {isMinimized ? 'chevron_right' : 'chevron_left'}
        </span>
      </button>

      <div className="flex flex-col gap-1 flex-grow w-full">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link
              key={item.path}
              href={item.path}
              title={isMinimized ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 font-label text-sm font-medium transition-all duration-300 ease-in-out rounded-xl ${
                isActive
                  ? 'bg-primary-container text-on-primary-container shadow-sm ring-1 ring-primary/10'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-primary hover:shadow-sm'
              } ${isMinimized ? 'justify-center px-0' : ''}`}
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              {!isMinimized && <span>{item.label}</span>}
            </Link>
          );
        })}
        
        <div className="mt-8 px-1">
          <Link
            href="/dashboard/campaigns?create=true"
            title={isMinimized ? "Buat Kampanye" : undefined}
            className={`w-full signature-texture-cta py-3 rounded-xl font-headline font-bold text-sm shadow-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 ${isMinimized ? 'px-0' : ''}`}
          >
            <span className="material-symbols-outlined text-sm">add</span>
            {!isMinimized && <span>Buat Kampanye</span>}
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-1 border-t border-outline-variant/20 pt-4 w-full">
        <Link 
          href="/dashboard/settings" 
          title={isMinimized ? "Pengaturan" : undefined}
          className={`flex items-center gap-3 px-3 py-2 text-on-surface-variant hover:bg-surface-container-high hover:text-primary font-label text-sm rounded-lg transition-all ${isMinimized ? 'justify-center px-0' : ''}`}
        >
          <span className="material-symbols-outlined text-[20px]">settings</span>
          {!isMinimized && <span>Pengaturan</span>}
        </Link>
        <button 
          title={isMinimized ? "Keluar" : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 text-outline hover:text-error hover:bg-error-container/30 transition-all font-label text-sm rounded-lg w-full text-left ${isMinimized ? 'justify-center px-0' : ''}`}
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
          {!isMinimized && <span>Keluar</span>}
        </button>
      </div>
    </aside>
  );
}
