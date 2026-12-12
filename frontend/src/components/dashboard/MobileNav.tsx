'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import Sheet from '@/components/ui/Sheet';
import { useConfirm } from '@/components/ui/ConfirmProvider';
import { springSnappy } from '@/lib/motion';
import { NAV_ITEMS, SETTINGS_ITEM, isNavActive, logout } from './nav';

/** 4 menu tersering di bilah bawah; sisanya di sheet "Lainnya" (tetap di zona jempol). */
const PRIMARY = NAV_ITEMS.slice(0, 4);
const MORE = [...NAV_ITEMS.slice(4), SETTINGS_ITEM];

export default function MobileNav() {
  const pathname = usePathname();
  const confirm = useConfirm();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE.some((i) => isNavActive(pathname, i.href));
  const close = () => setMoreOpen(false);

  const handleLogout = async () => {
    if (await confirm({ title: 'Keluar dari dashboard?', message: 'Sesi admin di perangkat ini akan diakhiri.', confirmLabel: 'Keluar', tone: 'danger' })) logout();
  };

  const tab = (active: boolean, icon: string, label: string) => (
    <>
      {active && (
        <motion.span layoutId="mobile-nav-active" transition={springSnappy} className="absolute inset-x-1 inset-y-1 rounded-2xl bg-primary/10" />
      )}
      <motion.span
        animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }}
        transition={springSnappy}
        className="material-symbols-outlined relative text-[24px]"
        style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
      >
        {icon}
      </motion.span>
      <span className="relative text-[11px] font-bold leading-none">{label}</span>
    </>
  );

  return (
    <>
      {/* Bilah bawah melayang. z-30: di atas konten, di bawah modal/sheet (z-50+). */}
      <nav
        className="md:hidden fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex items-stretch rounded-3xl bg-white/95 backdrop-blur-md p-1.5 shadow-float-hover ring-1 ring-outline-variant/25"
        aria-label="Navigasi utama"
      >
        {PRIMARY.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={clsx('relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 transition-colors', active ? 'text-primary' : 'text-on-surface-variant')}
            >
              {tab(active, item.icon, item.label)}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={clsx('relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 transition-colors', moreActive ? 'text-primary' : 'text-on-surface-variant')}
        >
          {tab(moreActive, 'menu', 'Lainnya')}
        </button>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Menu lainnya" size="sm">
        <Link
          href="/dashboard/campaigns?create=true"
          onClick={close}
          className="mb-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-on-primary shadow-md shadow-primary/25 active:scale-[0.98] transition-transform"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Buat Kampanye
        </Link>

        <ul className="divide-y divide-outline-variant/25">
          {MORE.map((item, i) => {
            const active = isNavActive(pathname, item.href);
            return (
              <li key={item.href} className="hbm-reveal" style={{ animationDelay: `${i * 40}ms` }}>
                <Link
                  href={item.href}
                  onClick={close}
                  className={clsx('flex min-h-14 items-center gap-3 px-1', active ? 'text-primary font-bold' : 'text-on-surface')}
                >
                  <span className={clsx('flex h-10 w-10 items-center justify-center rounded-xl', active ? 'bg-primary/10' : 'text-on-surface-variant')}>
                    <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                  </span>
                  <span className="flex-1 text-[15px]">{item.label}</span>
                  <span className="material-symbols-outlined text-[20px] text-outline">chevron_right</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={handleLogout} className="flex min-h-14 w-full items-center gap-3 px-1 text-error font-semibold">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl">
                <span className="material-symbols-outlined text-[22px]">logout</span>
              </span>
              <span className="text-[15px]">Keluar</span>
            </button>
          </li>
        </ul>
      </Sheet>
    </>
  );
}
