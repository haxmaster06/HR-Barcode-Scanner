'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import Sheet from '@/components/ui/Sheet';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import type { EducationLevelOption } from './ApplicantFilterFields';
import { API_URL, EXPERIENCE_OPTIONS, type Applicant } from './types';

interface Props {
  applicant: Applicant;
  educationLevels: EducationLevelOption[];
  open: boolean;
  onClose: () => void;
  onSaved: (updated: Partial<Applicant>) => void;
}

const TEXT_FIELDS = [
  { key: 'name', label: 'Nama lengkap', type: 'text', icon: 'person', autoComplete: 'name' },
  { key: 'email', label: 'Email', type: 'email', icon: 'mail', autoComplete: 'email' },
  { key: 'phone', label: 'No. telepon', type: 'tel', icon: 'call', autoComplete: 'tel' },
  { key: 'birth_place', label: 'Tempat lahir', type: 'text', icon: 'location_city', autoComplete: 'off' },
  { key: 'birth_date', label: 'Tanggal lahir', type: 'date', icon: 'cake', autoComplete: 'bday' },
  { key: 'address', label: 'Alamat domisili', type: 'text', icon: 'location_on', autoComplete: 'street-address' },
  { key: 'current_job_title', label: 'Posisi terakhir', type: 'text', icon: 'badge', autoComplete: 'organization-title' },
] as const;

function initialForm(a: Applicant): Record<string, string> {
  return {
    name: a.name || '',
    email: a.email || '',
    phone: a.phone || '',
    birth_place: a.birth_place || '',
    birth_date: a.birth_date ? a.birth_date.split('T')[0] : '',
    address: a.address || '',
    current_job_title: a.current_job_title || '',
    education: a.education || '',
    education_level_id: a.education_level_id ? String(a.education_level_id) : '',
    experience_years: a.experience_years || '',
  };
}

/** Form edit data pelamar. Pendidikan & pengalaman memakai pilihan master yang sama dengan form pelamar. */
export default function EditApplicantSheet({ applicant, educationLevels, open, onClose, onSaved }: Props) {
  const [form, setForm] = useState(() => initialForm(applicant));
  const [saving, setSaving] = useState(false);
  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  // Data lama bisa berisi pendidikan teks bebas tanpa jenjang master — tampilkan apa adanya.
  const eduOptions = [
    ...(form.education_level_id ? [] : [{ value: '', label: form.education ? `${form.education} (belum dipetakan)` : 'Pilih jenjang' }]),
    ...educationLevels.map((l) => ({ value: String(l.id), label: l.name })),
  ];
  const expOptions = [
    ...(EXPERIENCE_OPTIONS.some((o) => o.value === form.experience_years) ? [] : [{ value: form.experience_years, label: form.experience_years ? `${form.experience_years} (lama)` : 'Pilih pengalaman' }]),
    ...EXPERIENCE_OPTIONS,
  ];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { education_level_id, ...rest } = form;
    const payload: Record<string, string | number> = { ...rest };
    if (education_level_id) payload.education_level_id = Number(education_level_id);
    try {
      const res = await fetch(`${API_URL}/api/applicants/${applicant.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        onSaved(json.data);
        toast.success('Data pelamar diperbarui.');
        onClose();
      } else {
        const err = await res.json().catch(() => null);
        toast.error(err?.message || 'Gagal menyimpan perubahan.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Edit data pelamar"
      description={applicant.name}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
          <Button type="submit" form="edit-applicant-form" icon="save" loading={saving} className="flex-1">Simpan</Button>
        </>
      }
    >
      <form id="edit-applicant-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TEXT_FIELDS.map((f) => (
          <div key={f.key} className={f.key === 'address' || f.key === 'name' ? 'sm:col-span-2' : ''}>
            <label htmlFor={`edit-${f.key}`} className="field-label">{f.label}</label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">{f.icon}</span>
              <input
                id={`edit-${f.key}`}
                type={f.type}
                autoComplete={f.autoComplete}
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                className="field-input"
              />
            </div>
          </div>
        ))}
        <div>
          <span className="field-label">Pendidikan terakhir</span>
          <Select
            ariaLabel="Pendidikan terakhir"
            value={form.education_level_id}
            options={eduOptions}
            onChange={(id) => {
              set('education_level_id', id);
              const level = educationLevels.find((l) => String(l.id) === id);
              if (level) set('education', level.name);
            }}
          />
        </div>
        <div>
          <span className="field-label">Pengalaman kerja</span>
          <Select ariaLabel="Pengalaman kerja" value={form.experience_years} options={expOptions} onChange={(v) => set('experience_years', v)} />
        </div>
      </form>
    </Sheet>
  );
}
