'use client';

import { useState, useEffect } from 'react';

interface ConfigItem {
  key: string;
  value: string;
  group: string;
}

interface GroupedConfig {
  [group: string]: ConfigItem[];
}

export default function ScoringConfigTab() {
  const [configs, setConfigs] = useState<GroupedConfig>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      const response = await fetch(`${API_URL}/api/scoring-config`);
      const result = await response.json();
      if (result.status === 'success') {
        setConfigs(result.data);
      }
    } catch (error) {
      console.error('Gagal mengambil konfigurasi:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleValueChange = (key: string, value: string, group: string) => {
    setConfigs(prev => {
      const groupItems = [...(prev[group] || [])];
      const index = groupItems.findIndex(item => item.key === key);
      if (index > -1) {
        groupItems[index] = { ...groupItems[index], value };
      }
      return { ...prev, [group]: groupItems };
    });
  };

  const getConfigValue = (key: string, group: string) => {
    return configs[group]?.find(item => item.key === key)?.value || '';
  };

  const calculateTotalWeight = () => {
    const weights = configs['scoring'] || [];
    return weights
      .filter(item => item.key.startsWith('weight_'))
      .reduce((sum, item) => sum + parseInt(item.value || '0'), 0);
  };

  const handleSave = async () => {
    const total = calculateTotalWeight();
    if (total !== 100) {
      setMessage({ type: 'error', text: `Total bobot harus 100%. Saat ini: ${total}%` });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const allConfigs = Object.values(configs).flat();
      const response = await fetch(`${API_URL}/api/scoring-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: allConfigs })
      });
      const result = await response.json();
      if (result.status === 'success') {
        setMessage({ type: 'success', text: 'Konfigurasi berhasil disimpan.' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal menyimpan konfigurasi.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRecalculate = async () => {
    if (!confirm('Anda yakin ingin menghitung ulang skor untuk SEMUA pelamar? Proses ini tidak dapat dibatalkan.')) return;

    setRecalculating(true);
    setMessage({ type: 'success', text: 'Sedang menghitung ulang skor... Mohon tunggu.' });

    try {
      const response = await fetch(`${API_URL}/api/scoring-config/recalculate`, {
        method: 'POST'
      });
      const result = await response.json();
      if (result.status === 'success') {
        setMessage({ type: 'success', text: result.message });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal menghitung ulang skor.' });
    } finally {
      setRecalculating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-pulse">
        <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-primary animate-spin mb-4"></div>
        <p className="text-slate-400 text-sm font-medium">Memuat konfigurasi...</p>
      </div>
    );
  }

  const totalWeight = calculateTotalWeight();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Weights Card */}
      <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/20 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px] -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
        
        <div className="flex justify-between items-start mb-8 relative">
          <div>
            <h2 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">analytics</span>
              Bobot Penilaian Pelamar
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">Tentukan persentase kepentingan setiap kategori penilaian.</p>
          </div>
          <div className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${totalWeight === 100 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
            TOTAL: {totalWeight}%
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
          {[
            { key: 'weight_education', label: 'Pendidikan', icon: 'school' },
            { key: 'weight_experience', label: 'Pengalaman Kerja', icon: 'work_history' },
            { key: 'weight_skills', label: 'Keterampilan (Skills)', icon: 'auto_awesome' },
            { key: 'weight_dynamic', label: 'Pertanyaan Inti', icon: 'quiz' },
          ].map((item) => (
            <div key={item.key} className="space-y-4 p-4 rounded-2xl bg-surface-container/30 border border-outline-variant/10">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-outline-variant text-[20px]">{item.icon}</span>
                  <label className="text-[11px] font-black text-outline uppercase tracking-widest">{item.label}</label>
                </div>
                <div className="text-sm font-bold text-primary">{getConfigValue(item.key, 'scoring')}%</div>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                step="5"
                value={getConfigValue(item.key, 'scoring')}
                onChange={(e) => handleValueChange(item.key, e.target.value, 'scoring')}
                className="w-full accent-primary h-1.5 bg-outline-variant/30 rounded-full cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Thresholds Card */}
      <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/20 shadow-sm relative overflow-hidden group">
        <div className="flex items-start gap-6">
          <div className="flex-1 space-y-6">
            <div>
              <h2 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">leaderboard</span>
                Ambang Batas Dashboard
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">Target skor untuk klasifikasi kandidat di halaman utama.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
              <div>
                <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2.5">Skor Minimum "Lulus"</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={getConfigValue('threshold_qualified', 'dashboard')}
                    onChange={(e) => handleValueChange('threshold_qualified', e.target.value, 'dashboard')}
                    className="w-full pl-4 pr-12 py-3 bg-surface-container/50 border border-outline-variant/30 rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-outline">PTS</span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2.5">Skor Maksimum "Gagal"</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={getConfigValue('threshold_rejected', 'dashboard')}
                    onChange={(e) => handleValueChange('threshold_rejected', e.target.value, 'dashboard')}
                    className="w-full pl-4 pr-12 py-3 bg-surface-container/50 border border-outline-variant/30 rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-outline">PTS</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 flex gap-4 items-start">
               <span className="material-symbols-outlined text-primary text-[20px]">info</span>
               <p className="text-[11px] text-primary/80 leading-relaxed font-medium">
                 Parameter ini hanya mempengaruhi visualisasi pada Dashboard dan grafik. Pelamar tidak akan ditolak secara sistem secara otomatis berdasarkan angka ini.
               </p>
            </div>
          </div>
          <div className="hidden lg:block w-48 shrink-0 py-4 opacity-40 group-hover:opacity-60 transition-opacity translate-x-4">
             <span className="material-symbols-outlined text-[160px] text-primary select-none">monitoring</span>
          </div>
        </div>
      </div>

      {/* Recalculate Section */}
      <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/20 shadow-sm">
        <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
          <div className="flex gap-4">
             <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center shrink-0">
               <span className="material-symbols-outlined text-amber-600">refresh</span>
             </div>
             <div>
               <h3 className="font-headline font-bold text-on-surface">Hitung Ulang Skor</h3>
               <p className="text-xs text-on-surface-variant max-w-sm mt-0.5 font-medium italic">Wajib ditekan setelah mengubah bobot penilaian agar data pelamar lama terupdate.</p>
             </div>
          </div>
          <button 
            onClick={handleRecalculate}
            disabled={recalculating}
            className={`px-8 py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 ${recalculating ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest active:scale-95'}`}
          >
            {recalculating ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-300 border-t-primary rounded-full animate-spin"></div>
                Memproses...
              </>
            ) : (
              'Proses Recalculate'
            )}
          </button>
        </div>
      </div>

      {/* Action Bar */}
      <div className="pt-4 flex flex-col gap-4">
        {message && (
          <div className={`p-4 rounded-xl flex items-center gap-3 animate-in fade-in zoom-in slide-in-from-top-4 duration-300 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
            <span className="material-symbols-outlined text-[20px]">{message.type === 'success' ? 'check_circle' : 'error'}</span>
            <p className="text-xs font-bold">{message.text}</p>
          </div>
        )}
        
        <div className="flex gap-3">
          <button 
            onClick={handleSave}
            disabled={saving}
            className="signature-texture-cta px-10 py-3.5 rounded-xl font-bold text-sm shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}
            <span className="material-symbols-outlined text-sm">save</span>
          </button>
        </div>
      </div>
    </div>
  );
}
