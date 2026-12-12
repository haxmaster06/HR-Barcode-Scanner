'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Switch } from '@headlessui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import SmartAutocomplete from '@/components/dashboard/shared/SmartAutocomplete';
import Sheet from '@/components/ui/Sheet';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { useConfirm } from '@/components/ui/ConfirmProvider';

export interface CampaignFormValue {
  id: number;
  title: string;
  department: string;
  location?: string;
  seniority?: string;
  target_salary?: string;
  description?: string;
  status: string;
  priority: string;
  barcode_expiry_type?: string;
  expires_at?: string;
  closed_at?: string;
  min_education_id?: number;
  min_education?: { id: number; name: string };
  is_scoring_enabled?: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Kosong = buat kampanye baru; terisi = edit. */
  campaign?: CampaignFormValue | null;
  onSaved: (campaign: CampaignFormValue) => void;
}

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
const SENIORITY = ['Entry-Level', 'Mid-Level', 'Senior', 'Lead / Principal', 'Executive'];

function blankForm(c?: CampaignFormValue | null) {
  return {
    title: c?.title || '',
    department: c?.department || '',
    location: c?.location || '',
    seniority: c?.seniority || 'Mid-Level',
    target_salary: c?.target_salary || '',
    description: c?.description || '',
    status: c?.status || 'active',
    priority: c?.priority || 'medium',
    barcode_expiry_type: c?.barcode_expiry_type || 'unlimited',
    expires_at: c?.expires_at ? c.expires_at.slice(0, 16) : '',
    closed_at: c?.closed_at ? c.closed_at.slice(0, 10) : '',
    min_education_id: (c?.min_education_id ?? '') as string | number,
    is_scoring_enabled: c?.is_scoring_enabled !== false,
  };
}

/** Satu form untuk buat & edit kampanye (dulu dua modal yang 90% identik). */
export default function CampaignFormSheet({ open, onClose, campaign, onSaved }: Props) {
  const isEdit = !!campaign;
  const confirm = useConfirm();
  const [form, setForm] = useState(() => blankForm(campaign));
  const [educationName, setEducationName] = useState(campaign?.min_education?.name || '');
  const [locations, setLocations] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const set = <K extends keyof ReturnType<typeof blankForm>>(key: K, value: ReturnType<typeof blankForm>[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Saran lokasi dari kampanye yang sudah ada
  useEffect(() => {
    if (!open) return;
    fetch(`${API}/api/campaigns`)
      .then((r) => r.json())
      .then((json) => {
        if (json.status === 'success') setLocations(Array.from(new Set(json.data.map((c: { location?: string }) => c.location))).filter(Boolean) as string[]);
      })
      .catch((err) => console.error('Failed to fetch locations:', err));
  }, [open]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (isEdit && form.status !== campaign!.status) {
      if (form.status === 'closed' && !(await confirm({
        title: 'Tutup kampanye?',
        message: 'Pelamar yang membuka tautan ini akan melihat pesan "Lowongan sudah ditutup" dan tidak bisa mendaftar lagi.',
        confirmLabel: 'Ya, tutup',
        tone: 'danger',
      }))) return;
      if (form.status === 'paused' && !(await confirm({
        title: 'Tangguhkan kampanye?',
        message: 'Akses lamaran ditutup sementara sampai kampanye diaktifkan kembali.',
        confirmLabel: 'Ya, tangguhkan',
      }))) return;
    }

    setSubmitting(true);
    setErrors([]);
    const { status, priority, ...common } = form;
    const payload = {
      ...common,
      ...(isEdit ? { status, priority } : {}),
      closed_at: form.closed_at.trim() || null,
      expires_at: form.barcode_expiry_type === 'unlimited' ? null : form.expires_at.trim() || null,
      min_education_id: form.min_education_id === '' ? null : form.min_education_id,
    };
    try {
      const res = await fetch(`${API}/api/campaigns${isEdit ? `/${campaign!.id}` : ''}`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(isEdit ? 'Kampanye diperbarui.' : 'Kampanye dibuat — QR siap dibagikan.');
        onSaved(result.data);
        onClose();
      } else {
        const list = result.errors ? (Object.values(result.errors).flat() as string[]) : [result.message || 'Periksa kembali isian form.'];
        setErrors(list);
        toast.error(isEdit ? 'Gagal menyimpan kampanye.' : 'Gagal membuat kampanye.');
      }
    } catch {
      toast.error('Gagal terhubung ke server. Coba lagi sebentar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="xl"
      title={isEdit ? 'Edit kampanye' : 'Buat kampanye'}
      description={isEdit ? campaign!.title : 'Tentukan posisi yang dicari — token & QR dibuat otomatis.'}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
          <Button type="submit" form="campaign-form" loading={submitting} icon={isEdit ? 'save' : 'rocket_launch'} className="flex-[2]">
            {isEdit ? 'Simpan perubahan' : 'Buat kampanye'}
          </Button>
        </>
      }
    >
      <form id="campaign-form" onSubmit={submit} className="space-y-6">
        <AnimatePresence>
          {errors.length > 0 && (
            <motion.ul
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="list-disc space-y-1 rounded-xl border border-error/30 py-3 pl-8 pr-4 type-body text-error"
              role="alert"
            >
              {errors.map((er) => <li key={er}>{er}</li>)}
            </motion.ul>
          )}
        </AnimatePresence>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <SmartAutocomplete required label="Nama posisi *" placeholder="mis. Staff Akuntansi" value={form.title} onChange={(v) => set('title', v)} apiEndpoint="/master/job-titles" storeEndpoint="/master/job-titles" />
          </div>
          <SmartAutocomplete required label="Departemen *" placeholder="mis. Finance" value={form.department} onChange={(v) => set('department', v)} apiEndpoint="/master/departments" storeEndpoint="/master/departments" />
          <div>
            <label htmlFor="cf-location" className="field-label">Lokasi *</label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">location_on</span>
              <input id="cf-location" required list="cf-locations" placeholder="mis. Jakarta" className="field-input" value={form.location} onChange={(e) => set('location', e.target.value)} />
            </div>
            <datalist id="cf-locations">{locations.map((l) => <option key={l} value={l} />)}</datalist>
          </div>
          <div>
            <span className="field-label">Level senioritas</span>
            <Select ariaLabel="Level senioritas" value={form.seniority} onChange={(v) => set('seniority', v)} options={SENIORITY.map((s) => ({ value: s, label: s }))} />
          </div>
          <SmartAutocomplete
            label="Pendidikan minimal"
            placeholder="mis. SMA/SMK"
            value={educationName}
            onChange={(v) => set('min_education_id', v)}
            onSelect={(item) => setEducationName(item.name)}
            apiEndpoint="/master/education-levels"
            storeEndpoint="/master/education-levels"
            valueKey="id"
            allowNew={false}
          />
          <div>
            <label htmlFor="cf-salary" className="field-label">Kisaran gaji <span className="font-normal text-outline">(opsional)</span></label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">payments</span>
              <input id="cf-salary" placeholder="mis. Rp 6–8 jt" className="field-input" value={form.target_salary} onChange={(e) => set('target_salary', e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor="cf-closed" className="field-label">Batas akhir lamaran</label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">event</span>
              <input id="cf-closed" type="date" className="field-input" value={form.closed_at} onChange={(e) => set('closed_at', e.target.value)} />
            </div>
            <p className="ml-1 mt-1 type-meta text-outline">Kosongkan bila tanpa batas waktu.</p>
          </div>
        </div>

        {isEdit && (
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <span className="field-label">Status kampanye</span>
              <SegmentedControl
                ariaLabel="Status kampanye"
                value={form.status}
                onChange={(v) => set('status', v)}
                options={[{ value: 'active', label: 'Aktif' }, { value: 'paused', label: 'Ditangguhkan' }, { value: 'closed', label: 'Ditutup' }]}
              />
            </div>
            <div>
              <span className="field-label">Prioritas</span>
              <SegmentedControl
                ariaLabel="Prioritas"
                value={form.priority}
                onChange={(v) => set('priority', v)}
                options={[{ value: 'high', label: 'Tinggi' }, { value: 'medium', label: 'Sedang' }, { value: 'low', label: 'Rendah' }]}
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="cf-desc" className="field-label">Catatan internal</label>
          <div className="field field--textarea">
            <span className="material-symbols-outlined field-icon">notes</span>
            <textarea id="cf-desc" rows={4} placeholder="Kebutuhan khusus atau tujuan kampanye…" className="field-input" value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
        </div>

        {/* Masa berlaku QR */}
        <section className="space-y-4 rounded-2xl border border-outline-variant/50 p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 type-body font-bold text-on-surface">
                <span className="material-symbols-outlined text-[20px] text-primary">timer</span>
                Masa berlaku QR
              </h3>
              <p className="mt-0.5 type-meta text-on-surface-variant">
                {form.barcode_expiry_type === 'unlimited' ? 'QR aktif selama kampanye berstatus Aktif.' : 'Setelah waktu ini QR tidak bisa dipindai.'}
              </p>
            </div>
            <SegmentedControl
              ariaLabel="Masa berlaku QR"
              value={form.barcode_expiry_type}
              onChange={(v) => set('barcode_expiry_type', v)}
              options={[{ value: 'unlimited', label: 'Selamanya' }, { value: 'limited', label: 'Terbatas' }]}
              className="w-full sm:w-64"
            />
          </div>
          <AnimatePresence initial={false}>
            {form.barcode_expiry_type === 'limited' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <label htmlFor="cf-expires" className="field-label">Kedaluwarsa pada</label>
                <div className="field">
                  <span className="material-symbols-outlined field-icon">schedule</span>
                  <input id="cf-expires" required type="datetime-local" className="field-input" value={form.expires_at} onChange={(e) => set('expires_at', e.target.value)} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Penilaian otomatis */}
        <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-outline-variant/50 p-4 md:p-5">
          <span className="material-symbols-outlined text-[22px] text-primary">analytics</span>
          <span className="flex-1">
            <span className="block type-body font-bold text-on-surface">Penilaian otomatis</span>
            <span className="block type-meta text-on-surface-variant">
              {form.is_scoring_enabled ? 'Setiap pelamar baru dinilai otomatis.' : 'Pelamar tidak dinilai otomatis.'}
            </span>
          </span>
          <Switch
            checked={form.is_scoring_enabled}
            onChange={(v) => set('is_scoring_enabled', v)}
            className="group relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-outline-variant transition-colors data-[checked]:bg-primary"
          >
            <span className="inline-block h-5 w-5 translate-x-1 rounded-full bg-white shadow transition-transform group-data-[checked]:translate-x-6" />
          </Switch>
        </label>
      </form>
    </Sheet>
  );
}
