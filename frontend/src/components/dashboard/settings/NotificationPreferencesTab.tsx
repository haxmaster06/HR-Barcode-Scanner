'use client';

import { useState, useEffect } from 'react';

interface NotificationSetting {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  category: 'channel' | 'event' | 'other';
}

export default function NotificationPreferencesTab() {
  const [settings, setSettings] = useState<NotificationSetting[]>([
    // Channels
    { id: 'chan_realtime', label: 'Push Realtime', description: 'Terima notifikasi instan di dashboard saat aplikasi terbuka.', enabled: true, category: 'channel' },
    { id: 'chan_browser', label: 'Notifikasi Browser', description: 'Tampilkan notifikasi desktop melalui sistem operasi.', enabled: false, category: 'channel' },
    { id: 'chan_email', label: 'Laporan Email', description: 'Kirim ringkasan aktivitas harian ke email admin.', enabled: true, category: 'channel' },
    
    // Events
    { id: 'ev_new_applicant', label: 'Pelamar Baru', description: 'Beritahu saat ada kandidat baru yang mendaftar.', enabled: true, category: 'event' },
    { id: 'ev_status_change', label: 'Perubahan Status', description: 'Beritahu saat status lamaran diubah oleh admin lain.', enabled: true, category: 'event' },
    { id: 'ev_campaign_expiry', label: 'Kampanye Berakhir', description: 'Peringatan 24 jam sebelum kampanye kedaluwarsa.', enabled: true, category: 'event' },
    
    // Others
    { id: 'opt_sound', label: 'Suara Notifikasi', description: 'Mainkan efek suara saat notifikasi baru masuk.', enabled: true, category: 'other' },
  ]);

  const [isQuietMode, setIsQuietMode] = useState(false);
  const [quietHours, setQuietHours] = useState({ start: '22:00', end: '07:00' });
  const [isSaving, setIsSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('hr_notification_prefs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.settings) setSettings(parsed.settings);
        if (parsed.isQuietMode !== undefined) setIsQuietMode(parsed.isQuietMode);
        if (parsed.quietHours) setQuietHours(parsed.quietHours);
      } catch (e) {
        console.error('Failed to parse saved notification prefs');
      }
    }
  }, []);

  const handleToggle = (id: string) => {
    setSettings(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  };

  const handleSave = () => {
    setIsSaving(true);
    const data = { settings, isQuietMode, quietHours };
    localStorage.setItem('hr_notification_prefs', JSON.stringify(data));
    
    // Dispatch custom event for TopNav to pick up (especially for sound)
    window.dispatchEvent(new CustomEvent('notification_prefs_updated', { detail: data }));

    setTimeout(() => {
      setIsSaving(false);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }, 600);
  };

  const renderSection = (category: 'channel' | 'event' | 'other', title: string, icon: string) => (
    <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/20 shadow-sm">
      <h3 className="text-sm font-headline font-bold text-on-surface flex items-center gap-2 mb-6">
        <span className="material-symbols-outlined text-primary text-[20px]">{icon}</span>
        {title}
      </h3>
      <div className="space-y-6">
        {settings.filter(s => s.category === category).map(setting => (
          <div key={setting.id} className="flex items-start justify-between gap-4 group">
            <div className="flex-1">
              <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">{setting.label}</p>
              <p className="text-xs text-on-surface-variant mt-0.5">{setting.description}</p>
            </div>
            <button 
              onClick={() => handleToggle(setting.id)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${setting.enabled ? 'bg-primary' : 'bg-outline-variant/30'}`}
            >
              <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-surface-container-lowest shadow ring-0 transition duration-200 ease-in-out ${setting.enabled ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 max-w-4xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderSection('channel', 'Saluran Notifikasi', 'notifications_active')}
        {renderSection('event', 'Kegiatan Pemicu', 'event_note')}
      </div>

      <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/20 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-bl-[100px] -mr-8 -mt-8"></div>
        
        <div className="flex items-center justify-between mb-6 relative">
          <h3 className="text-sm font-headline font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-600 text-[20px]">dark_mode</span>
            Mode Senyap (Quiet Hours)
          </h3>
          <button 
            onClick={() => setIsQuietMode(!isQuietMode)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isQuietMode ? 'bg-amber-600' : 'bg-outline-variant/30'}`}
          >
            <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-surface-container-lowest shadow ring-0 transition duration-200 ease-in-out ${isQuietMode ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-300 ${isQuietMode ? 'opacity-100' : 'opacity-40 grayscale pointer-events-none'}`}>
          <div>
            <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Mulai Senyap</label>
            <input 
              type="time" 
              value={quietHours.start}
              onChange={e => setQuietHours({...quietHours, start: e.target.value})}
              className="w-full bg-surface-container/50 border border-outline-variant/30 rounded-xl px-4 py-2.5 text-sm font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Berakhir Melalui</label>
            <input 
              type="time" 
              value={quietHours.end}
              onChange={e => setQuietHours({...quietHours, end: e.target.value})}
              className="w-full bg-surface-container/50 border border-outline-variant/30 rounded-xl px-4 py-2.5 text-sm font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <p className="md:col-span-2 text-[11px] text-amber-700/70 font-medium italic">
            Selama periode ini, semua efek suara dan notifikasi browser akan dibisukan secara otomatis.
          </p>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/20 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${settings.find(s=>s.id==='opt_sound')?.enabled ? 'bg-primary/10 text-primary' : 'bg-surface-container text-outline-variant'}`}>
              <span className="material-symbols-outlined">{settings.find(s=>s.id==='opt_sound')?.enabled ? 'volume_up' : 'volume_off'}</span>
            </div>
            <div>
              <p className="text-sm font-bold text-on-surface">Efek Suara</p>
              <p className="text-xs text-on-surface-variant font-medium">Mainkan suara saat ada notifikasi baru masuk.</p>
            </div>
          </div>
          <button 
            onClick={() => handleToggle('opt_sound')}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${settings.find(s=>s.id==='opt_sound')?.enabled ? 'bg-primary' : 'bg-outline-variant/30'}`}
          >
            <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-surface-container-lowest shadow ring-0 transition duration-200 ease-in-out ${settings.find(s=>s.id==='opt_sound')?.enabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <div className="pt-4 flex items-center gap-4">
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="signature-texture-cta px-10 py-3.5 rounded-xl font-bold text-sm shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              Menyimpan...
            </>
          ) : (
            <>
              Simpan Preferensi
              <span className="material-symbols-outlined text-sm">save</span>
            </>
          )}
        </button>

        {showToast && (
          <div className="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-xl border border-emerald-100 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-left-4">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            Preferensi berhasil diperbarui
          </div>
        )}
      </div>
    </div>
  );
}
