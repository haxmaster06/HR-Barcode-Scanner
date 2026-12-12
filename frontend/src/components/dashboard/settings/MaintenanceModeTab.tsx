'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

export default function MaintenanceModeTab() {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);


  const fetchConfig = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${API}/api/scoring-config`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const json = await res.json();
      if (json.status === 'success') {
        // Response is grouped by 'group' field, maintenance configs are under 'system'
        const systemConfigs = json.data?.system || [];
        const allConfigs = Object.values(json.data || {}).flat() as any[];
        const configs = systemConfigs.length > 0 ? systemConfigs : allConfigs;
        const modeConfig = configs.find((c: any) => c.key === 'maintenance_mode');
        const msgConfig = configs.find((c: any) => c.key === 'maintenance_message');
        setEnabled(modeConfig?.value === '1');
        setMessage(msgConfig?.value || 'Sistem sedang dalam perbaikan. Silakan coba lagi nanti.');
      }
    } catch (err) {
      console.error('Failed to fetch maintenance config:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${API}/api/scoring-config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          configs: [
            { key: 'maintenance_mode', value: enabled ? '1' : '0', group: 'system' },
            { key: 'maintenance_message', value: message, group: 'system' }
          ]
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success(enabled ? 'Mode maintenance aktif — form pelamar ditutup sementara.' : 'Konfigurasi maintenance disimpan.');
    } catch (err) {
      console.error('Failed to save maintenance config:', err);
      toast.error('Gagal menyimpan konfigurasi.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-5 md:p-6 rounded-2xl shadow-float space-y-4">
        <div className="h-6 w-48 hbm-skeleton rounded-lg"></div>
        <div className="h-12 w-full hbm-skeleton rounded-xl"></div>
        <div className="h-24 w-full hbm-skeleton rounded-xl"></div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white p-5 md:p-6 rounded-2xl shadow-float">
        <h2 className="type-title text-on-surface mb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">construction</span>
          Mode Pemeliharaan
        </h2>
        <p className="type-meta text-on-surface-variant mb-6">
          Aktifkan mode ini untuk menonaktifkan sementara area pelamar. Pelamar yang mengakses formulir lamaran akan melihat halaman pemeliharaan.
        </p>

        {/* Toggle */}
        <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/50 mb-6">
          <div>
            <p className="font-bold type-body text-on-surface">Status Maintenance</p>
            <p className="type-meta text-on-surface-variant mt-0.5">
              {enabled ? (
                <span className="inline-flex items-center gap-1 text-amber-800 font-semibold"><span className="material-symbols-outlined text-[16px]">warning</span>Aktif — area pelamar tidak dapat diakses</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-success font-semibold"><span className="material-symbols-outlined text-[16px]">check_circle</span>Nonaktif — sistem berjalan normal</span>
              )}
            </p>
          </div>
          <button
            onClick={() => setEnabled(!enabled)}
            className={`relative w-14 h-7 rounded-full transition-all duration-300 shadow-inner ${
              enabled ? 'bg-amber-500' : 'bg-outline-variant/40'
            }`}
          >
            <div
              className={`absolute top-0.5 w-6 h-6 bg-surface-container-lowest rounded-full shadow-md transition-all duration-300 ${
                enabled ? 'left-7' : 'left-0.5'
              }`}
            ></div>
          </button>
        </div>

        {/* Message */}
        <div className="space-y-2 mb-6">
          <label className="field-label">Pesan untuk Pelamar</label>
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            rows={3}
            className="input-modern min-h-11 resize-none"
            placeholder="Masukkan pesan yang akan ditampilkan ke pelamar..."
          />
          <p className="text-[10px] text-outline">Pesan ini akan ditampilkan di halaman maintenance saat pelamar mencoba mengakses formulir.</p>
        </div>

        {/* Preview */}
        {enabled && (
          <div className="p-5 bg-amber-50 border border-amber-200 rounded-xl mb-6">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-amber-600 text-lg">visibility</span>
              <span className="type-meta font-bold text-amber-700 uppercase tracking-wider">Preview Tampilan Pelamar</span>
            </div>
            <div className="bg-surface-container-lowest rounded-lg p-4 text-center border border-amber-100">
              <span className="material-symbols-outlined text-3xl text-amber-500 mb-2">construction</span>
              <h3 className="type-heading text-on-surface mb-1">Mode Pemeliharaan</h3>
              <p className="type-meta text-on-surface-variant">{message || 'Belum ada pesan.'}</p>
            </div>
          </div>
        )}

        {/* Save */}
        <div className="pt-4 border-t border-outline-variant/20 flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="signature-texture-cta font-bold type-body px-6 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>}
            Simpan Konfigurasi
          </button>
        </div>
      </div>

    </>
  );
}
