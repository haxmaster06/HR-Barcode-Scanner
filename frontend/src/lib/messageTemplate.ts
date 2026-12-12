/**
 * Logika murni untuk template pesan WhatsApp ke kandidat.
 *
 * Semua fungsi di sini bebas DOM dan bebas React supaya bisa diuji langsung
 * lewat `node --test --experimental-strip-types src/lib/messageTemplate.test.ts`.
 *
 * WhatsApp hanya menerima teks polos + *tebal* _miring_ ~coret~, jadi keluaran
 * akhir dari semua ini selalu satu string biasa.
 */

export type ApplicantStatus = 'interviewing' | 'qualified' | 'rejected';

export interface MessageTemplateRecord {
  id: number;
  name: string;
  status: ApplicantStatus;
  body: string;
  default_time: string | null;
  is_default: boolean;
}

export const STATUS_LABELS: Record<ApplicantStatus, string> = {
  interviewing: 'Interview',
  qualified: 'Diterima',
  rejected: 'Ditolak',
};

/** Variabel yang nilainya diisi sistem, bukan diketik HR. */
export const BUILTIN_VARS = [
  { key: 'nama', label: 'Nama pelamar', sample: 'Edi Widiantoro' },
  { key: 'posisi', label: 'Posisi dilamar', sample: 'Driver' },
  { key: 'hari', label: 'Hari interview', sample: 'Senin' },
  { key: 'tanggal', label: 'Tanggal interview', sample: '28 September 2026' },
  { key: 'jam', label: 'Jam interview', sample: '09.00' },
  { key: 'lokasi', label: 'Lokasi/tempat', sample: 'Kantor HBM Corporation' },
] as const;

const BUILTIN_KEYS = new Set<string>(BUILTIN_VARS.map((v) => v.key));
const VAR_PATTERN = /\{([a-zA-Z0-9_]+)\}/g;

/**
 * Ubah nama variabel jadi label yang enak dibaca: nama_pewawancara -> "Nama pewawancara".
 */
export function labelForVar(key: string): string {
  const words = key.replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Variabel yang ditulis HR tapi bukan bawaan sistem. Inilah yang nanti
 * dimunculkan sebagai kotak isian di popup kirim.
 */
export function extractCustomVars(body: string): string[] {
  const found: string[] = [];
  for (const match of body.matchAll(VAR_PATTERN)) {
    const key = match[1];
    if (!BUILTIN_KEYS.has(key) && !found.includes(key)) {
      found.push(key);
    }
  }
  return found;
}

/**
 * Isi placeholder. Yang tidak punya nilai sengaja DIBIARKAN sebagai {key}
 * supaya HR langsung sadar ada yang belum terisi / salah ketik.
 */
export function renderTemplate(body: string, vars: Record<string, string | undefined>): string {
  return body.replace(VAR_PATTERN, (whole, key: string) => {
    const value = vars[key];
    return value === undefined || value === '' ? whole : value;
  });
}

/** Placeholder yang masih tersisa setelah render. */
export function findUnfilled(text: string): string[] {
  return [...new Set([...text.matchAll(VAR_PATTERN)].map((m) => m[1]))];
}

// === Format tanggal & jam (Intl bawaan platform, tanpa library) ===

/**
 * '2026-09-28' -> Date lokal. Hindari new Date(string) yang di-parse sebagai UTC.
 * Mengembalikan null untuk input kosong/tak lengkap — pemanggil wajib menangani
 * "tanggal belum dipilih" alih-alih menampilkan tanggal palsu.
 */
export function parseDateInput(value: string): Date | null {
  const [y, m, d] = value.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return new Date(y, m - 1, d);
}

export function formatHari(date: Date): string {
  return date.toLocaleDateString('id-ID', { weekday: 'long' });
}

export function formatTanggal(date: Date): string {
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * 'HH:MM' -> bagian jam & menit yang pasti valid untuk pemilih jam 24 jam.
 * Menit dibulatkan ke bawah ke kelipatan `step` supaya nilai lama seperti
 * '09:07' tetap terpilih, bukan jatuh diam-diam ke '00'.
 */
export function splitTime(value: string, step = 5): { hour: string; minute: string } {
  const pad = (n: number) => String(n).padStart(2, '0');
  if (!value) return { hour: '09', minute: '00' };

  const [h, m] = value.split(':');
  const hourNum = Number(h);
  const minNum = Number(m);

  const hour = h !== '' && Number.isInteger(hourNum) && hourNum >= 0 && hourNum <= 23 ? hourNum : 9;
  const minute = m !== undefined && m !== '' && Number.isInteger(minNum) && minNum >= 0 && minNum <= 59
    ? Math.floor(minNum / step) * step
    : 0;

  return { hour: pad(hour), minute: pad(minute) };
}

/** '09:00' -> '09.00'. HR menulis jam dengan titik. */
export function formatJam(time: string): string {
  return time.replace(':', '.');
}

/** 'YYYY-MM-DD' + 'HH:MM' -> 'YYYY-MM-DD HH:MM:00' untuk kolom interview_at. */
export function toSqlDateTime(dateInput: string, time: string): string {
  return `${dateInput} ${time}:00`;
}

// === Nomor WhatsApp ===

/**
 * Normalisasi ke format internasional tanpa tanda plus.
 * Menangani 08xx, 62xx, +62xx, dan 0062xx — versi lama merusak yang terakhir
 * (0062... jadi 62062...) karena hanya mengganti satu nol di depan.
 */
export function normalizePhone(phone: string): string {
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('62')) return d;
  if (d.startsWith('0')) {
    d = d.replace(/^0+/, '');
    return d.startsWith('62') ? d : '62' + d;
  }
  return '62' + d;
}

export function waLink(phone: string, text: string): string {
  return `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(text)}`;
}

// === Preview ===

const ESCAPE_MAP: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

/**
 * Ubah markup WhatsApp jadi HTML untuk gelembung preview.
 *
 * Escaping dilakukan DULU: isi template ditulis manusia lalu dirender lewat
 * dangerouslySetInnerHTML, jadi ini batas kepercayaan, bukan kosmetik.
 */
export function waMarkupToHtml(text: string): string {
  return text
    .replace(/[&<>]/g, (c) => ESCAPE_MAP[c])
    .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
    .replace(/_([^_\n]+)_/g, '<em>$1</em>')
    .replace(/~([^~\n]+)~/g, '<del>$1</del>');
}

/**
 * Preview memakai data contoh — dipakai di Message Builder.
 */
export function sampleVars(): Record<string, string> {
  return Object.fromEntries(BUILTIN_VARS.map((v) => [v.key, v.sample]));
}
