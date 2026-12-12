'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import clsx from 'clsx';
import UserManagementTab from '@/components/dashboard/settings/UserManagementTab';
import ScoringConfigTab from '@/components/dashboard/settings/ScoringConfigTab';
import NotificationPreferencesTab from '@/components/dashboard/settings/NotificationPreferencesTab';
import SecurityAccessTab from '@/components/dashboard/settings/SecurityAccessTab';
import MaintenanceModeTab from '@/components/dashboard/settings/MaintenanceModeTab';
import { springSnappy, springSoft } from '@/lib/motion';

const TABS = [
  { key: 'profile', label: 'Profil', icon: 'corporate_fare' },
  { key: 'scoring', label: 'Penilaian', icon: 'analytics' },
  { key: 'users', label: 'Admin', icon: 'manage_accounts' },
  { key: 'notifications', label: 'Notifikasi', icon: 'notifications' },
  { key: 'security', label: 'Keamanan', icon: 'shield_lock' },
  { key: 'maintenance', label: 'Maintenance', icon: 'construction' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

/** Info sistem baca-saja. Dulu berupa input + tombol "Simpan" yang tidak menyimpan apa pun. */
function ProfileTab() {
  const rows = [
    { label: 'Nama perusahaan', value: 'HBM Corporation' },
    { label: 'Portal kandidat', value: process.env.NEXT_PUBLIC_APPLICANT_URL || '-' },
    { label: 'API & realtime', value: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100' },
  ];
  return (
    <section className="rounded-2xl bg-white p-5 shadow-float md:p-6">
      <h2 className="type-title text-on-surface">Profil sistem</h2>
      <p className="mb-4 type-meta text-on-surface-variant">Nilai ini diatur lewat konfigurasi server saat deploy, bukan dari dashboard.</p>
      <dl className="divide-y divide-outline-variant/25">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="type-body text-on-surface-variant">{r.label}</dt>
            <dd className="break-all type-body font-semibold text-on-surface sm:text-right">{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('profile');

  return (
    <div className="space-y-5">
      <header className="hbm-reveal">
        <h1 className="type-display text-on-surface">Pengaturan</h1>
        <p className="mt-1 type-body text-on-surface-variant">Penilaian otomatis, akun admin, keamanan, dan status layanan.</p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        {/* Navigasi: geser horizontal di HP, kolom vertikal di desktop */}
        <nav aria-label="Bagian pengaturan" className="-mx-4 overflow-x-auto px-4 scrollbar-hide lg:sticky lg:top-20 lg:mx-0 lg:overflow-visible lg:px-0">
          <div className="inline-flex gap-1 rounded-2xl bg-white p-1.5 shadow-float lg:flex lg:w-full lg:flex-col">
            {TABS.map((tab) => {
              const active = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  aria-current={active ? 'page' : undefined}
                  className={clsx(
                    'relative flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-4 type-body font-semibold transition-colors lg:w-full',
                    active ? 'text-on-primary' : 'text-on-surface-variant hover:text-primary',
                  )}
                >
                  {active && <motion.span layoutId="settings-tab" transition={springSnappy} className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/25" />}
                  <span className="material-symbols-outlined relative text-[20px]">{tab.icon}</span>
                  <span className="relative">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={activeTab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={springSoft} className="min-w-0">
            {activeTab === 'profile' && <ProfileTab />}
            {activeTab === 'scoring' && <ScoringConfigTab />}
            {activeTab === 'users' && <UserManagementTab />}
            {activeTab === 'notifications' && <NotificationPreferencesTab />}
            {activeTab === 'security' && <SecurityAccessTab />}
            {activeTab === 'maintenance' && <MaintenanceModeTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
