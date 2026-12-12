'use client';

import SegmentedControl from '@/components/ui/SegmentedControl';
import ChipGroup from '@/components/ui/ChipGroup';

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

const labelClass = 'block text-[10px] font-bold uppercase tracking-wider text-outline-variant mb-2 ml-1';
const selectClass =
  'w-full min-h-11 bg-white border border-outline-variant/50 rounded-xl text-sm px-3 py-2.5 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm cursor-pointer';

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
        <select value={values.status} onChange={(e) => onChange('status', e.target.value)} className={selectClass}>
          <option>Semua Status</option>
          <option value="pending">Baru / Pending</option>
          <option value="interviewing">Interview</option>
          <option value="qualified">Diterima</option>
          <option value="rejected">Ditolak</option>
        </select>
      </div>

      {/* Score */}
      <div>
        <label className={labelClass}>Kualitas (Skor)</label>
        <select value={values.score} onChange={(e) => onChange('score', e.target.value)} className={selectClass}>
          <option>Semua Skor</option>
          <option>Sangat Direkomendasikan (≥ 80%)</option>
          <option>Direkomendasikan (60% - 79%)</option>
          <option>Dipertimbangkan (40% - 59%)</option>
          <option>Tidak Disarankan (&lt; 40%)</option>
        </select>
      </div>

      {/* Campaign */}
      <div>
        <label className={labelClass}>Posisi Lowongan</label>
        <select value={values.campaign} onChange={(e) => onChange('campaign', e.target.value)} className={selectClass}>
          <option>Semua Posisi</option>
          {campaigns.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Priority */}
      <div>
        <label className={labelClass}>Prioritas Posisi</label>
        <select value={values.priority} onChange={(e) => onChange('priority', e.target.value)} className={selectClass}>
          <option>Semua Prioritas</option>
          <option>Tinggi</option>
          <option>Sedang</option>
          <option>Rendah</option>
        </select>
      </div>

      {/* Date */}
      <div>
        <label className={labelClass}>Kapan Melamar?</label>
        <select value={values.date} onChange={(e) => onChange('date', e.target.value)} className={selectClass}>
          <option>Semua Waktu</option>
          <option>Hari Ini</option>
          <option>Dalam 7 Hari</option>
          <option>Bulan Ini</option>
        </select>
      </div>
    </div>
  );
}
