'use client';

import SegmentedControl from '@/components/ui/SegmentedControl';
import ChipGroup from '@/components/ui/ChipGroup';
import Select from '@/components/ui/Select';

/**
 * Kumpulan kontrol filter pelamar. Presentational — semua nilai & perubahan
 * dikelola induk. Dipakai bersama di Popover desktop & bottom-sheet mobile.
 */

export interface ApplicantFilterValues {
  /** '' | 'male' | 'female' — dikirim apa adanya sebagai `gender`. */
  gender: string;
  status: string;
  score: string;
  campaign: string;
  priority: string;
  /** Id jenjang master dipisah koma ('' = semua) — dikirim sebagai `education_levels`. */
  education: string;
  experience: string;
  date: string;
}

export interface EducationLevelOption {
  id: number;
  name: string;
}

export const GENDER_LABELS: Record<string, string> = { male: 'Laki-laki', female: 'Perempuan' };

export const APPLICANT_FILTER_DEFAULTS: ApplicantFilterValues = {
  gender: '',
  status: 'Semua Status',
  score: 'Semua Skor',
  campaign: 'Semua Posisi',
  priority: 'Semua Prioritas',
  education: '',
  experience: 'Semua Pengalaman',
  date: 'Semua Waktu',
};

/** Label pendek untuk chip filter aktif. */
export const APPLICANT_FILTER_LABELS: Record<keyof ApplicantFilterValues, string> = {
  gender: 'Gender',
  status: 'Status',
  score: 'Skor',
  campaign: 'Posisi',
  priority: 'Prioritas',
  education: 'Pendidikan',
  experience: 'Pengalaman',
  date: 'Waktu',
};

interface Props {
  values: ApplicantFilterValues;
  onChange: <K extends keyof ApplicantFilterValues>(key: K, value: string) => void;
  campaigns: string[];
  educationLevels: EducationLevelOption[];
  /** Susunan grid; default 1 kolom (sheet mobile). Popover desktop pakai 2 kolom. */
  columns?: 1 | 2;
}

const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-2 ml-1';
/** Opsi yang nilai = labelnya (backend menerima label apa adanya). */
const same = (labels: string[]) => labels.map((l) => ({ value: l, label: l }));

export default function ApplicantFilterFields({ values, onChange, campaigns, educationLevels, columns = 1 }: Props) {
  const selectedEdu = values.education.split(',').filter(Boolean).map(Number);
  const wide = columns === 2 ? 'sm:col-span-2' : '';
  return (
    <div className={`grid gap-4 ${columns === 2 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
      {/* Gender */}
      <div className={wide}>
        <label className={labelClass}>Jenis Kelamin</label>
        <SegmentedControl
          ariaLabel="Jenis kelamin"
          value={values.gender}
          onChange={(v) => onChange('gender', v)}
          options={[
            { value: '', label: 'Semua' },
            { value: 'male', label: 'Laki-laki' },
            { value: 'female', label: 'Perempuan' },
          ]}
        />
      </div>

      {/* Education — multi-pilih jenjang dari master data */}
      <div className={wide}>
        <label className={labelClass}>Pendidikan Terakhir {selectedEdu.length > 0 && <span className="normal-case tracking-normal text-primary">· {selectedEdu.length} dipilih</span>}</label>
        {educationLevels.length > 0 ? (
          <ChipGroup
            ariaLabel="Pendidikan terakhir"
            options={educationLevels.map((l) => ({ value: l.id, label: l.name }))}
            selected={selectedEdu}
            onChange={(ids) => onChange('education', ids.join(','))}
          />
        ) : (
          <p className="text-xs text-outline-variant ml-1">Memuat jenjang pendidikan…</p>
        )}
      </div>

      {/* Status */}
      <div>
        <label className={labelClass}>Status Pelamar</label>
        <Select
          ariaLabel="Status pelamar"
          value={values.status}
          onChange={(v) => onChange('status', v)}
          options={[
            { value: 'Semua Status', label: 'Semua Status' },
            { value: 'pending', label: 'Baru / Pending' },
            { value: 'interviewing', label: 'Interview' },
            { value: 'qualified', label: 'Diterima' },
            { value: 'rejected', label: 'Ditolak' },
          ]}
        />
      </div>

      {/* Score */}
      <div>
        <label className={labelClass}>Kualitas (Skor)</label>
        <Select
          ariaLabel="Kualitas skor"
          value={values.score}
          onChange={(v) => onChange('score', v)}
          options={same(['Semua Skor', 'Sangat Direkomendasikan (≥ 80%)', 'Direkomendasikan (60% - 79%)', 'Dipertimbangkan (40% - 59%)', 'Tidak Disarankan (< 40%)'])}
        />
      </div>

      {/* Campaign */}
      <div>
        <label className={labelClass}>Posisi Lowongan</label>
        <Select ariaLabel="Posisi lowongan" value={values.campaign} onChange={(v) => onChange('campaign', v)} options={same(['Semua Posisi', ...campaigns])} />
      </div>

      {/* Priority */}
      <div>
        <label className={labelClass}>Prioritas Posisi</label>
        <Select ariaLabel="Prioritas posisi" value={values.priority} onChange={(v) => onChange('priority', v)} options={same(['Semua Prioritas', 'Tinggi', 'Sedang', 'Rendah'])} />
      </div>

      {/* Date */}
      <div>
        <label className={labelClass}>Kapan Melamar?</label>
        <Select ariaLabel="Waktu melamar" value={values.date} onChange={(v) => onChange('date', v)} options={same(['Semua Waktu', 'Hari Ini', 'Dalam 7 Hari', 'Bulan Ini'])} />
      </div>
    </div>
  );
}
