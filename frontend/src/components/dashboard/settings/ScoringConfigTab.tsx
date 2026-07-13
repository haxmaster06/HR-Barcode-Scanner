'use client';

import { useState, useEffect, useCallback } from 'react';

interface ConfigItem {
  key: string;
  value: string;
  group: string;
}

interface GroupedConfig {
  [group: string]: ConfigItem[];
}

const WEIGHT_KEYS = [
  'weight_education',
  'weight_experience',
  'weight_document',
  'weight_certificate_portfolio',
] as const;

type WeightKey = typeof WEIGHT_KEYS[number];

const WEIGHT_META: Record<WeightKey, { label: string; icon: string; desc: string }> = {
  weight_education: { label: 'Pendidikan', icon: 'school', desc: 'Tingkat pendidikan terakhir pelamar' },
  weight_experience: { label: 'Pengalaman Kerja', icon: 'work_history', desc: 'Lama pengalaman kerja relevan' },
  weight_document: { label: 'Kelengkapan Dokumen', icon: 'description', desc: 'KTP, foto diri, CV, ijazah' },
  weight_certificate_portfolio: { label: 'Sertifikat & Portfolio', icon: 'workspace_premium', desc: 'Sertifikat, transkrip, portfolio, GitHub' },
};

const SCORING_PRESETS = [
  {
    key: 'balanced',
    name: 'Standard Balanced',
    description: 'Kesetaraan bobot 25% di semua kategori.',
    icon: 'balance',
    color: 'emerald',
    weights: { weight_education: 25, weight_experience: 25, weight_document: 25, weight_certificate_portfolio: 25 }
  },
  {
    key: 'experience',
    name: 'Experience Focus',
    description: 'Mengutamakan jam terbang (40%) dan pendidikan.',
    icon: 'account_tree',
    color: 'blue',
    weights: { weight_education: 25, weight_experience: 40, weight_document: 20, weight_certificate_portfolio: 15 }
  },
  {
    key: 'document',
    name: 'Document First',
    description: 'Prioritas kelengkapan dokumen & sertifikat.',
    icon: 'folder_open',
    color: 'purple',
    weights: { weight_education: 20, weight_experience: 20, weight_document: 35, weight_certificate_portfolio: 25 }
  },
  {
    key: 'default',
    name: 'HBM Default v2.1',
    description: 'Konfigurasi default: Exp 35%, Edu & Doc 25%, Cert 15%.',
    icon: 'auto_awesome',
    color: 'amber',
    weights: { weight_education: 25, weight_experience: 35, weight_document: 25, weight_certificate_portfolio: 15 }
  }
];

export default function ScoringConfigTab() {
  const [configs, setConfigs] = useState<GroupedConfig>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const response = await fetch(`${API_URL}/api/scoring-config`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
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

  const getConfigValue = useCallback((key: string, group: string): number => {
    return parseInt(configs[group]?.find(item => item.key === key)?.value || '0');
  }, [configs]);

  // Auto-balance: when one slider changes, distribute the delta proportionally to the others
  const handleWeightChange = (changedKey: WeightKey, newValue: number) => {
    setActivePreset('custom');
    
    const currentValues: Record<WeightKey, number> = {} as any;
    WEIGHT_KEYS.forEach(k => {
      currentValues[k] = getConfigValue(k, 'scoring');
    });

    const oldValue = currentValues[changedKey];
    const delta = newValue - oldValue;
    if (delta === 0) return;

    // Calculate remaining keys and their total
    const otherKeys = WEIGHT_KEYS.filter(k => k !== changedKey);
    const otherTotal = otherKeys.reduce((sum, k) => sum + currentValues[k], 0);

    const newValues: Record<WeightKey, number> = { ...currentValues };
    newValues[changedKey] = newValue;

    if (otherTotal > 0) {
      // Distribute delta proportionally
      let distributed = 0;
      otherKeys.forEach((k, idx) => {
        if (idx === otherKeys.length - 1) {
          // Last one takes remainder to ensure exact 100
          newValues[k] = Math.max(0, 100 - newValue - distributed);
        } else {
          const proportion = currentValues[k] / otherTotal;
          const adjustment = Math.round(delta * proportion);
          newValues[k] = Math.max(0, currentValues[k] - adjustment);
          distributed += newValues[k];
        }
      });
    } else {
      // All others are 0, distribute remaining equally
      const remaining = 100 - newValue;
      const each = Math.floor(remaining / otherKeys.length);
      otherKeys.forEach((k, idx) => {
        newValues[k] = idx === otherKeys.length - 1 ? remaining - each * (otherKeys.length - 1) : each;
      });
    }

    // Apply to state
    setConfigs(prev => {
      const groupItems = [...(prev['scoring'] || [])];
      WEIGHT_KEYS.forEach(k => {
        const index = groupItems.findIndex(item => item.key === k);
        if (index > -1) {
          groupItems[index] = { ...groupItems[index], value: String(newValues[k]) };
        } else {
          groupItems.push({ key: k, value: String(newValues[k]), group: 'scoring' });
        }
      });
      return { ...prev, scoring: groupItems };
    });
  };

  const applyPreset = (presetKey: string) => {
    const preset = SCORING_PRESETS.find(p => p.key === presetKey);
    if (!preset) return;
    setActivePreset(presetKey);
    setConfigs(prev => {
      const groupItems = [...(prev['scoring'] || [])];
      (Object.entries(preset.weights) as [WeightKey, number][]).forEach(([k, v]) => {
        const index = groupItems.findIndex(item => item.key === k);
        if (index > -1) {
          groupItems[index] = { ...groupItems[index], value: String(v) };
        } else {
          groupItems.push({ key: k, value: String(v), group: 'scoring' });
        }
      });
      return { ...prev, scoring: groupItems };
    });
  };

  const calculateTotalWeight = () => {
    return WEIGHT_KEYS.reduce((sum, k) => sum + getConfigValue(k, 'scoring'), 0);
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
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const allConfigs = Object.values(configs).flat();
      const response = await fetch(`${API_URL}/api/scoring-config`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify({ configs: allConfigs })
      });
      const result = await response.json();
      if (result.status === 'success') {
        setMessage({ type: 'success', text: 'Konfigurasi berhasil disimpan.' });
      }
    } catch {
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
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const response = await fetch(`${API_URL}/api/scoring-config/recalculate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const result = await response.json();
      if (result.status === 'success') {
        setMessage({ type: 'success', text: result.message });
      }
    } catch {
      setMessage({ type: 'error', text: 'Gagal menghitung ulang skor.' });
    } finally {
      setRecalculating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-pulse">
        <div className="w-12 h-12 rounded-full border-4 border-outline-variant/15 border-t-primary animate-spin mb-4"></div>
        <p className="text-outline-variant text-sm font-medium">Memuat konfigurasi...</p>
      </div>
    );
  }

  const totalWeight = calculateTotalWeight();
  const colorMap: Record<string, { active: string; icon: string; text: string }> = {
    emerald: { active: 'border-emerald-500 bg-emerald-50/50 ring-emerald-100', icon: 'bg-emerald-500', text: 'text-emerald-600' },
    blue: { active: 'border-blue-500 bg-blue-50/50 ring-blue-100', icon: 'bg-blue-500', text: 'text-blue-600' },
    purple: { active: 'border-purple-500 bg-purple-50/50 ring-purple-100', icon: 'bg-purple-500', text: 'text-purple-600' },
    amber: { active: 'border-amber-500 bg-amber-50/50 ring-amber-100', icon: 'bg-amber-500', text: 'text-amber-600' },
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Weights Card */}
      <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/20 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px] -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
        
        <div className="flex justify-between items-start mb-4 relative">
          <div>
            <h2 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">analytics</span>
              Bobot Penilaian v2.1
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">4 dimensi penilaian otomatis. Slider auto-balance agar total tetap 100%.</p>
          </div>
          <div className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${totalWeight === 100 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
            TOTAL: {totalWeight}%
          </div>
        </div>

        {/* Presets Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8 relative">
          {SCORING_PRESETS.map((p) => {
            const isActive = activePreset === p.key;
            const c = colorMap[p.color] || colorMap.emerald;

            return (
              <button
                key={p.key}
                type="button"
                onClick={() => applyPreset(p.key)}
                className={`flex flex-col items-start p-4 rounded-2xl border-2 transition-all duration-300 text-left group/preset relative overflow-hidden ${
                  isActive 
                    ? `${c.active} shadow-lg ring-4` 
                    : 'border-outline-variant/10 bg-surface-container/20 hover:border-outline-variant/30 hover:bg-surface-container/50'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 group-hover/preset:scale-110 transition-transform ${isActive ? `${c.icon} text-white` : `bg-surface-container ${c.text}`}`}>
                  <span className="material-symbols-outlined text-[18px]">{p.icon}</span>
                </div>
                <h4 className={`text-[11px] font-black uppercase tracking-widest mb-1 ${isActive ? c.text : 'text-on-surface'}`}>{p.name}</h4>
                <p className="text-[10px] text-on-surface-variant font-medium leading-relaxed opacity-70 group-hover/preset:opacity-100">{p.description}</p>
                {isActive && <div className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${c.icon} animate-ping`}></div>}
              </button>
            );
          })}
        </div>

        {/* Weight Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
          {WEIGHT_KEYS.map((key) => {
            const meta = WEIGHT_META[key];
            const val = getConfigValue(key, 'scoring');
            return (
              <div key={key} className="space-y-3 p-4 rounded-2xl bg-surface-container/30 border border-outline-variant/10">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-outline-variant text-[20px]">{meta.icon}</span>
                    <div>
                      <label className="text-[11px] font-black text-outline uppercase tracking-widest block">{meta.label}</label>
                      <p className="text-[9px] text-on-surface-variant font-medium">{meta.desc}</p>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-primary min-w-[40px] text-right">{val}%</div>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  step="5"
                  value={val}
                  onChange={(e) => handleWeightChange(key, parseInt(e.target.value))}
                  className="w-full accent-primary h-1.5 bg-outline-variant/30 rounded-full cursor-pointer"
                />
                {/* Visual bar */}
                <div className="h-1 bg-outline-variant/20 rounded-full overflow-hidden">
                  <div className="h-full bg-primary/60 rounded-full transition-all duration-300" style={{ width: `${val}%` }}></div>
                </div>
              </div>
            );
          })}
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
                    value={configs['dashboard']?.find(i => i.key === 'threshold_qualified')?.value || ''}
                    onChange={(e) => {
                      setConfigs(prev => {
                        const items = [...(prev['dashboard'] || [])];
                        const idx = items.findIndex(i => i.key === 'threshold_qualified');
                        if (idx > -1) items[idx] = { ...items[idx], value: e.target.value };
                        return { ...prev, dashboard: items };
                      });
                    }}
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
                    value={configs['dashboard']?.find(i => i.key === 'threshold_rejected')?.value || ''}
                    onChange={(e) => {
                      setConfigs(prev => {
                        const items = [...(prev['dashboard'] || [])];
                        const idx = items.findIndex(i => i.key === 'threshold_rejected');
                        if (idx > -1) items[idx] = { ...items[idx], value: e.target.value };
                        return { ...prev, dashboard: items };
                      });
                    }}
                    className="w-full pl-4 pr-12 py-3 bg-surface-container/50 border border-outline-variant/30 rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-outline">PTS</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 flex gap-4 items-start">
               <span className="material-symbols-outlined text-primary text-[20px]">info</span>
               <p className="text-[11px] text-primary/80 leading-relaxed font-medium">
                 Parameter ini hanya mempengaruhi visualisasi pada Dashboard dan grafik. Pelamar tidak akan ditolak secara otomatis berdasarkan angka ini.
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
            className={`px-8 py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 ${recalculating ? 'bg-surface-container text-outline-variant cursor-not-allowed' : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest active:scale-95'}`}
          >
            {recalculating ? (
              <>
                <div className="w-4 h-4 border-2 border-outline-variant/40 border-t-primary rounded-full animate-spin"></div>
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
