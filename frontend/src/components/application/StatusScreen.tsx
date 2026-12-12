'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import clsx from 'clsx';

const TONES = {
  primary: 'bg-primary/10 text-primary',
  amber: 'bg-amber-50 text-amber-800',
  error: 'bg-error/10 text-error',
} as const;

interface Props {
  icon: string;
  tone?: keyof typeof TONES;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}

/** Layar status kandidat (beranda, maintenance, kedaluwarsa, tidak ditemukan) — satu pola, mobile-first. */
export default function StatusScreen({ icon, tone = 'primary', title, children, actions }: Props) {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-surface px-5 py-10 text-center">
      <Image src="/logo-hbm-corp.png" alt="HBM Corporation" width={150} height={50} className="mb-10 h-auto w-36" priority />
      <motion.span
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 14 }}
        className={clsx('mb-6 flex h-24 w-24 items-center justify-center rounded-[1.75rem] shadow-float', TONES[tone])}
      >
        <span className="material-symbols-outlined text-[48px]">{icon}</span>
      </motion.span>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.45 }} className="max-w-md">
        <h1 className="type-display text-on-surface">{title}</h1>
        {children && <div className="mt-3 type-body text-on-surface-variant">{children}</div>}
        {actions && <div className="mt-8 flex flex-col items-center gap-3">{actions}</div>}
      </motion.div>
      <p className="mt-12 type-meta text-outline">© {new Date().getFullYear()} HBM Corporation · Sistem Rekrutmen</p>
    </main>
  );
}

/** Tautan utama bergaya tombol untuk layar status. */
export function StatusLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="flex min-h-12 items-center justify-center rounded-2xl bg-primary px-8 type-heading text-on-primary shadow-lg shadow-primary/30 active:scale-[0.97] transition-transform">
      {children}
    </a>
  );
}
