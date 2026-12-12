'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import clsx from 'clsx';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import { useConfirm } from '@/components/ui/ConfirmProvider';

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
    name: 'Seimbang',
    description: 'Bobot sama rata 25% di semua kategori.',
    icon: 'balance',
    color: 'emerald',
    weights: { weight_education: 25, weight_experience: 25, weight_document: 25, weight_certificate_portfolio: 25 }
  },
  {
    key: 'experience',
    name: 'Fokus pengalaman',
    description: 'Mengutamakan jam terbang (40%).',
    icon: 'account_tree',
    color: 'blue',
    weights: { weight_education: 25, weight_experience: 40, weight_document: 20, weight_certificate_portfolio: 15 }
  },
  {
    key: 'document',
    name: 'Dokumen dulu',
    description: 'Prioritas kelengkapan dokumen & sertifikat.',
    icon: 'folder_open',
    color: 'purple',
    weights: { weight_education: 20, weight_experience: 20, weight_document: 35, weight_certificate_portfolio: 25 }
  },
  {
    key: 'default',
    name: 'Bawaan HBM v2.1',
    description: 'Pengalaman 35%, pendidikan & dokumen 25%, sertifikat 15%.',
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
  const confirm = useConfirm();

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
    
    const currentValues = {} as Record<WeightKey, number>;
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
      toast.error(`Total bobot harus 100% (saat ini ${total}%).`);
      return;
    }
    setSaving(true);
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
        toast.success('Konfigurasi penilaian disimpan.');
      }
    } catch {
      toast.error('Gagal menyimpan konfigurasi.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecalculate = async () => {
    if (!(await confirm({
      title: 'Hitung ulang skor semua pelamar?',
      message: 'Skor seluruh pelamar akan diganti dengan hasil perhitungan bobot saat ini. Tidak bisa dibatalkan.',
      confirmLabel: 'Hitung ulang',
      tone: 'danger',
    }))) return;
    setRecalculating(true);
    const pending = toast.loading('Menghitung ulang skor… mohon tunggu.');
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
      if (result.status === 'success') toast.success(result.message || 'Skor dihitung ulang.', { id: pending });
      else toast.error(result.message || 'Gagal menghitung ulang skor.', { id: pending });
    } catch {
      toast.error('Gagal menghitung ulang skor.', { id: pending });
    } finally {
      setRecalculating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-72" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const totalWeight = calculateTotalWeight();
  // Preset aktif juga dikenali dari bobot tersimpan (bukan hanya saat diklik).
  const currentPreset = activePreset ?? SCORING_PRESETS.find((p) => WEIGHT_KEYS.every((k) => p.weights[k] === getConfigValue(k, 'scoring')))?.key;
  const shades = ['bg-primary', 'bg-primary/70', 'bg-primary/45', 'bg-primary/25'];
  const thresholdInput = (key: 'threshold_qualified' | 'threshold_rejected', label: string) => (
    <div>
      <label htmlFor={`th-${key}`} className="field-label">{label}</label>
      <div className="field">
        <span className="material-symbols-outlined field-icon">{key === 'threshold_qualified' ? 'trending_up' : 'trending_down'}</span>
        <input
          id={`th-${key}`}
          type="number"
          inputMode="numeric"
          value={configs['dashboard']?.find((i) => i.key === key)?.value || ''}
          onChange={(e) => {
            setConfigs((prev) => {
              const items = [...(prev['dashboard'] || [])];
              const idx = items.findIndex((i) => i.key === key);
              if (idx > -1) items[idx] = { ...items[idx], value: e.target.value };
              return { ...prev, dashboard: items };
            });
          }}
          className="field-input font-bold tabular-nums"
        />
        <span className="pr-4 type-meta font-semibold text-outline">poin</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Bobot */}
      <section className="rounded-2xl bg-white p-5 shadow-float md:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="type-title text-on-surface">Bobot penilaian</h2>
            <p className="type-meta text-on-surface-variant">Empat dimensi skor otomatis. Geser satu, sisanya menyesuaikan agar total 100%.</p>
          </div>
          <span className={clsx('rounded-full px-3 py-1 type-meta font-bold ring-1 ring-inset', totalWeight === 100 ? 'text-success ring-success/30' : 'text-error ring-error/30')}>
            Total {totalWeight}%
          </span>
        </div>

        {/* Komposisi live: batang bertumpuk ikut bergerak saat slider digeser */}
        <div className="mb-6 flex h-4 gap-0.5 overflow-hidden rounded-full bg-primary/8" aria-hidden>
          {WEIGHT_KEYS.map((k, i) => (
            <motion.div key={k} layout className={clsx('h-full', shades[i])} style={{ width: `${getConfigValue(k, 'scoring')}%` }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          {/* Preset sebagai pilihan radio (bukan kartu kembar) */}
          <div role="radiogroup" aria-label="Preset bobot" className="space-y-2">
            <p className="type-overline text-on-surface-variant">Preset cepat</p>
            {SCORING_PRESETS.map((p) => {
              const active = currentPreset === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => applyPreset(p.key)}
                  className={clsx('flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left ring-1 ring-inset transition-all', active ? 'bg-primary/[0.05] ring-primary/40' : 'ring-outline-variant/50 hover:ring-primary/30')}
                >
                  <span className={clsx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-2 ring-inset', active ? 'ring-primary' : 'ring-outline-variant')}>
                    {active && <motion.span layoutId="preset-dot" className="h-2.5 w-2.5 rounded-full bg-primary" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={clsx('block type-heading', active ? 'text-primary' : 'text-on-surface')}>{p.name}</span>
                    <span className="block type-meta text-on-surface-variant">{p.description}</span>
                    <span className="mt-2 flex h-1.5 gap-px overflow-hidden rounded-full" aria-hidden>
                      {WEIGHT_KEYS.map((k, i) => <span key={k} className={shades[i]} style={{ width: `${p.weights[k]}%` }} />)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Slider */}
          <div className="divide-y divide-outline-variant/25">
            {WEIGHT_KEYS.map((key, i) => {
              const meta = WEIGHT_META[key];
              const val = getConfigValue(key, 'scoring');
              return (
                <div key={key} className="py-3 first:pt-0">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor={`w-${key}`} className="flex items-center gap-2">
                      <span className={clsx('h-2.5 w-2.5 rounded-full', shades[i])} />
                      <span>
                        <span className="block type-body font-semibold text-on-surface">{meta.label}</span>
                        <span className="block type-meta text-on-surface-variant">{meta.desc}</span>
                      </span>
                    </label>
                    <span className="type-stat text-primary">{val}%</span>
                  </div>
                  <input
                    id={`w-${key}`}
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={val}
                    onChange={(e) => handleWeightChange(key, parseInt(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-primary"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ambang batas */}
      <section className="rounded-2xl bg-white p-5 shadow-float md:p-6">
        <h2 className="type-title text-on-surface">Ambang batas dashboard</h2>
        <p className="mb-4 type-meta text-on-surface-variant">Hanya memengaruhi klasifikasi di grafik — pelamar tidak ditolak otomatis.</p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {thresholdInput('threshold_qualified', 'Skor minimum "lulus"')}
          {thresholdInput('threshold_rejected', 'Skor maksimum "gagal"')}
        </div>
      </section>

      {/* Hitung ulang */}
      <section className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-float md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
            <span className="material-symbols-outlined">refresh</span>
          </span>
          <div>
            <h3 className="type-heading text-on-surface">Hitung ulang skor</h3>
            <p className="type-meta text-on-surface-variant">Jalankan setelah bobot diubah supaya skor pelamar lama ikut diperbarui.</p>
          </div>
        </div>
        <Button variant="secondary" icon="autorenew" loading={recalculating} onClick={handleRecalculate} className="shrink-0">Hitung ulang</Button>
      </section>

      <div className="flex justify-end max-md:sticky max-md:bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.5rem)] max-md:z-20">
        <Button icon="save" loading={saving} onClick={handleSave} className="max-md:w-full max-md:shadow-float-hover">Simpan konfigurasi</Button>
      </div>
    </div>
  );
}
