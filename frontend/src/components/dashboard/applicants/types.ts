import { formatDistanceToNow } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

export interface Applicant {
  id: number;
  name: string;
  email: string;
  phone: string;
  score: number;
  is_scoring_enabled: boolean;
  status: string;
  interview_at?: string | null;
  created_at?: string;
  campaign?: {
    title: string;
    location?: string;
    priority?: string;
    is_scoring_enabled?: boolean;
  };
  metadata?: {
    education: string;
    experience_years: string;
    integrity_warnings: number;
    score_breakdown: {
      education: number;
      experience: number;
      document_completeness: number;
      certificate_portfolio: number;
    };
  };
  executive_summary?: string;
  avatar?: string;
  current_job_title?: string;
  education?: string;
  education_level_id?: number | null;
  experience_years?: string;
  position_target?: string;
  address?: string;
  birth_place?: string;
  birth_date?: string;
  graduation_major?: string;
  photo_ktp?: string;
  photo_self?: string;
  document_cv?: string;
  document_ijazah?: string;
  document_sertifikat?: string[];
  gender?: string;
  document_transcript?: string;
  portfolio_url?: string;
  github_url?: string;
  document_portfolio?: string;
  file_urls?: {
    photo_ktp?: string;
    photo_self?: string;
    document_cv?: string;
    document_ijazah?: string;
    document_transcript?: string;
    document_portfolio?: string;
    document_sertifikat?: string[];
    dynamic?: Record<string, string>;
  };
  answers?: {
    id: number;
    answer: string;
    score: number;
    question?: {
      id: number;
      question: string;
      type: string;
      parent_id?: number | null;
    };
  }[];
}

export type SortColumn = 'name' | 'score' | 'status' | 'created_at';

/** Nilai experience_years sama persis dengan form pelamar (Step2). */
export const EXPERIENCE_OPTIONS = [
  { value: 'fresh-graduate', label: 'Fresh graduate' },
  { value: '0-2', label: '0–2 tahun' },
  { value: '3-5', label: '3–5 tahun' },
  { value: '6-10', label: '6–10 tahun' },
  { value: '11-15', label: '11–15 tahun' },
  { value: '15+', label: 'Lebih dari 15 tahun' },
];

export function experienceLabel(a: Applicant): string {
  const exp = a.experience_years || a.metadata?.experience_years || '';
  if (!exp || exp === '0' || exp === 'fresh-graduate') return 'Fresh graduate';
  return EXPERIENCE_OPTIONS.find((o) => o.value === exp)?.label ?? `${exp} tahun`;
}

export const initials = (name: string) =>
  name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().substring(0, 2) : '?';

export function formatDate(dateStr?: string | null): string {
  if (!dateStr || dateStr === '-') return '-';
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** "3 hari yang lalu" — lebih cepat dipindai daripada tanggal lengkap. */
export function relativeDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : formatDistanceToNow(d, { addSuffix: true, locale: localeId });
}

export const isScored = (a: Applicant) => a.campaign?.is_scoring_enabled !== false && a.is_scoring_enabled !== false;

/** Warna semantik skor: ≥80 hijau, ≥60 primary, ≥40 amber, sisanya merah. */
export function scoreTone(score: number) {
  if (score >= 80) return { text: 'text-success', bar: 'bg-success', label: 'Sangat direkomendasikan' };
  if (score >= 60) return { text: 'text-primary', bar: 'bg-primary', label: 'Direkomendasikan' };
  if (score >= 40) return { text: 'text-amber-700', bar: 'bg-amber-500', label: 'Dipertimbangkan' };
  return { text: 'text-error', bar: 'bg-error', label: 'Tidak disarankan' };
}

export function scoreBreakdown(a: Applicant) {
  const b = a.metadata?.score_breakdown;
  return [
    { label: 'Pendidikan', val: b?.education || 0 },
    { label: 'Pengalaman', val: b?.experience || 0 },
    { label: 'Kelengkapan dokumen', val: b?.document_completeness || 0 },
    { label: 'Sertifikat & portofolio', val: b?.certificate_portfolio || 0 },
  ];
}

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
