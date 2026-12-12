'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';

const navItems = [
  { icon: 'grid_view', label: 'Beranda', path: '/dashboard' },
  { icon: 'qr_code_scanner', label: 'Kampanye', path: '/dashboard/campaigns' },
  { icon: 'groups', label: 'Pelamar', path: '/dashboard/applicants' },
  { icon: 'description', label: 'Template', path: '/dashboard/templates' },
  { icon: 'forum', label: 'Template Pesan', path: '/dashboard/message-templates' },
  { icon: 'database', label: 'Master Data', path: '/dashboard/master-data' },
  { icon: 'monitor_heart', label: 'Audit Log', path: '/dashboard/audit-logs' },
];

const spring = { type: 'spring' as const, stiffness: 380, damping: 34 };
const pillSpring = { type: 'spring' as const, stiffness: 500, damping: 38 };

export default function Sidebar() {
  const pathname = usePathname();
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('sidebar_minimized') === 'true') setIsMinimized(true);
  }, []);

  const toggleMinimize = () => {
    setIsMinimized((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_minimized', String(next));
      return next;
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  const Label = ({ children }: { children: React.ReactNode }) => (
    <AnimatePresence initial={false}>
      {!isMinimized && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -6 }}
          transition={{ duration: 0.16 }}
          className="relative z-10 truncate whitespace-nowrap"
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );

  return (
    <motion.aside
      initial={false}
      animate={{ width: isMinimized ? 76 : 256 }}
      transition={spring}
      className="hidden md:flex flex-col h-[calc(100vh-64px)] sticky top-16 border-r border-outline-variant/20 bg-surface-container-lowest relative"
    >
      {/* Toggle collapse */}
      <motion.button
        onClick={toggleMinimize}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.9 }}
        className="absolute -right-3.5 top-5 z-20 w-7 h-7 flex items-center justify-center rounded-full bg-surface-container-lowest border border-outline-variant/30 text-on-surface-variant hover:text-primary hover:border-primary/40 shadow-sm hover:shadow transition-colors"
        title={isMinimized ? 'Perbesar menu' : 'Perkecil menu'}
        aria-label="Toggle sidebar"
      >
        <motion.span animate={{ rotate: isMinimized ? 180 : 0 }} transition={spring} className="material-symbols-outlined text-[18px]">
          chevron_left
        </motion.span>
      </motion.button>

      <div className="flex-1 flex flex-col gap-1 p-3 pt-6 overflow-y-auto overflow-x-hidden">
        <AnimatePresence initial={false}>
          {!isMinimized && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-3 mb-1 text-[10px] font-bold uppercase tracking-[0.15em] text-outline-variant"
            >
              Menu
            </motion.p>
          )}
        </AnimatePresence>

        <LayoutGroup id="sidebar-nav">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link key={item.path} href={item.path} title={isMinimized ? item.label : undefined}>
                <motion.div
                  whileHover={{ x: isActive ? 0 : 3 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className={`group relative flex items-center gap-3 rounded-xl font-label text-sm font-medium ${
                    isMinimized ? 'justify-center px-0 py-3' : 'px-3 py-2.5'
                  } ${isActive ? 'text-primary font-semibold' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  {isActive && (
                    <>
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={pillSpring}
                        className="absolute inset-0 rounded-xl bg-primary/10"
                      />
                      <motion.span
                        layoutId="sidebar-active-bar"
                        transition={pillSpring}
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-primary"
                      />
                    </>
                  )}
                  <span
                    className={`material-symbols-outlined text-[21px] relative z-10 transition-transform duration-200 ${
                      isActive ? '' : 'group-hover:scale-110'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <Label>{item.label}</Label>
                </motion.div>
              </Link>
            );
          })}
        </LayoutGroup>

        {/* CTA */}
        <motion.div className="mt-6" whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
          <Link
            href="/dashboard/campaigns?create=true"
            title={isMinimized ? 'Buat Kampanye' : undefined}
            className={`flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary font-bold text-sm shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-shadow ${
              isMinimized ? 'w-[52px] h-[52px] mx-auto' : 'w-full py-3'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <Label>Buat Kampanye</Label>
          </Link>
        </motion.div>
      </div>

      {/* Footer */}
      <div className="flex flex-col gap-1 border-t border-outline-variant/15 p-3">
        <Link href="/dashboard/settings" title={isMinimized ? 'Pengaturan' : undefined}>
          <motion.div
            whileHover={{ x: 3 }}
            whileTap={{ scale: 0.97 }}
            className={`flex items-center gap-3 rounded-xl font-label text-sm font-medium ${
              isMinimized ? 'justify-center px-0 py-3' : 'px-3 py-2.5'
            } ${
              pathname === '/dashboard/settings'
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[21px]">settings</span>
            <Label>Pengaturan</Label>
          </motion.div>
        </Link>
        <motion.button
          onClick={handleLogout}
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.97 }}
          title={isMinimized ? 'Keluar' : undefined}
          className={`flex items-center gap-3 rounded-xl font-label text-sm font-medium text-on-surface-variant hover:bg-error/10 hover:text-error transition-colors w-full text-left ${
            isMinimized ? 'justify-center px-0 py-3' : 'px-3 py-2.5'
          }`}
        >
          <span className="material-symbols-outlined text-[21px]">logout</span>
          <Label>Keluar</Label>
        </motion.button>
      </div>
    </motion.aside>
  );
}
