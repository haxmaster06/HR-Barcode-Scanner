'use client';

import { useState } from 'react';
import UserManagementTab from '@/components/dashboard/settings/UserManagementTab';
import ScoringConfigTab from '@/components/dashboard/settings/ScoringConfigTab';
import NotificationPreferencesTab from '@/components/dashboard/settings/NotificationPreferencesTab';
import SecurityAccessTab from '@/components/dashboard/settings/SecurityAccessTab';
import MaintenanceModeTab from '@/components/dashboard/settings/MaintenanceModeTab';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('Profil Perusahaan');
  
  const tabs = ['Profil Perusahaan', 'Konfigurasi Scoring', 'Manajemen Pengguna (Admin)', 'Preferensi Notifikasi', 'Keamanan & Akses', 'Mode Maintenance'];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center bg-surface-container-lowest p-6 rounded-2xl ambient-shadow border border-outline-variant/20">
        <div>
          <h1 className="text-2xl font-headline font-extrabold text-on-surface tracking-tight">Pengaturan Sistem</h1>
          <p className="text-sm text-on-surface-variant mt-1 font-medium">Kelola preferensi akun dan konfigurasi platform rekrutmen Anda.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-2">
          {tabs.map((tab) => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab)}
              className={`w-full text-left px-4 py-3 rounded-xl font-headline text-sm font-bold transition-colors ${
                activeTab === tab 
                  ? 'bg-primary-container text-on-primary-container shadow-sm border border-primary/10' 
                  : 'text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="lg:col-span-3 space-y-6">
          {activeTab === 'Profil Perusahaan' && (
            <>
              <div className="bg-surface-container-lowest p-8 rounded-2xl ambient-shadow border border-outline-variant/20">
                <h2 className="text-lg font-headline font-bold text-on-surface mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">corporate_fare</span>
                  Profil Perusahaan
                </h2>
                
                <div className="space-y-5">
                  <div>
                    <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Nama Perusahaan</label>
                    <input 
                      type="text" 
                      defaultValue="HBM Corporation" 
                      className="w-full border border-outline-variant/40 rounded-xl px-4 py-2.5 text-sm font-medium text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Domain Utama</label>
                    <input 
                      type="text" 
                      defaultValue="hrrecruit.site" 
                      disabled
                      className="w-full bg-surface-container border border-outline-variant/30 text-on-surface-variant rounded-xl px-4 py-2.5 text-sm font-medium opacity-70 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Base URL API (QR Code)</label>
                    <input 
                      type="text" 
                      defaultValue={process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'} 
                      className="w-full border border-outline-variant/40 rounded-xl px-4 py-2.5 text-sm font-medium text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                    <p className="text-[10px] text-outline mt-1">Digunakan untuk backend Reverb & routing formulir pelamar.</p>
                  </div>
                  
                  <div className="pt-4">
                     <button className="signature-texture-cta font-bold text-sm px-6 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all">
                       Simpan Perubahan
                     </button>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-8 rounded-2xl ambient-shadow border border-outline-variant/20">
                <h2 className="text-lg font-headline font-bold text-on-surface mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">palette</span>
                  Branding & Tema
                </h2>
                
                <div className="flex items-center justify-between p-4 bg-surface-container rounded-xl border border-outline-variant/20">
                  <div>
                    <p className="font-bold text-sm text-on-surface">Digital Concierge Theme</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">Tema <em>light mode</em> wajib untuk pengalaman eksklusif.</p>
                  </div>
                  <div className="w-12 h-6 bg-primary rounded-full relative shadow-inner cursor-not-allowed opacity-80">
                    <div className="absolute right-1 top-1 w-4 h-4 bg-surface-container-lowest rounded-full shadow-sm"></div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'Manajemen Pengguna (Admin)' && (
            <UserManagementTab />
          )}

          {activeTab === 'Konfigurasi Scoring' && (
            <ScoringConfigTab />
          )}

          {activeTab === 'Preferensi Notifikasi' && (
            <NotificationPreferencesTab />
          )}

          {activeTab === 'Keamanan & Akses' && (
            <SecurityAccessTab />
          )}

          {activeTab === 'Mode Maintenance' && (
            <MaintenanceModeTab />
          )}
        </div>
      </div>
    </div>
  );
}
