'use client';

/**
 * Kumpulan kontrol filter pelamar (7 select). Presentational — semua nilai &
 * perubahan dikelola induk. Dipakai bersama di Popover desktop & bottom-sheet mobile.
 */

export interface ApplicantFilterValues {
  status: string;
  score: string;
  campaign: string;
  priority: string;
  education: string;
  experience: string;
  date: string;
}

export const APPLICANT_FILTER_DEFAULTS: ApplicantFilterValues = {
  status: 'Semua Status',
  score: 'Semua Skor',
  campaign: 'Semua Posisi',
  priority: 'Semua Prioritas',
  education: 'Semua Pendidikan',
  experience: 'Semua Pengalaman',
  date: 'Semua Waktu',
};

/** Label pendek untuk chip filter aktif. */
export const APPLICANT_FILTER_LABELS: Record<keyof ApplicantFilterValues, string> = {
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
  /** Susunan grid; default 1 kolom (sheet mobile). Popover desktop pakai 2 kolom. */
  columns?: 1 | 2;
}

const labelClass = 'block text-[10px] font-bold uppercase tracking-wider text-outline-variant mb-2 ml-1';
const selectClass =
  'w-full bg-surface-container-low border border-outline-variant/10 rounded-xl text-sm px-3 py-2.5 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm cursor-pointer';

export default function ApplicantFilterFields({ values, onChange, campaigns, columns = 1 }: Props) {
  return (
    <div className={`grid gap-4 ${columns === 2 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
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

      {/* Education */}
      <div>
        <label className={labelClass}>Pendidikan Terakhir</label>
        <select value={values.education} onChange={(e) => onChange('education', e.target.value)} className={selectClass}>
          <option>Semua Pendidikan</option>
          <option>Pascasarjana (S2/S3)</option>
          <option>Sarjana (S1/D4)</option>
          <option>Diploma (D1-D3)</option>
          <option>SMA/SMK</option>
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
