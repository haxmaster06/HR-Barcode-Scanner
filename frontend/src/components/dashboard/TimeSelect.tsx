'use client';

/**
 * Pemilih jam 24 jam.
 *
 * <input type="time"> merender AM/PM mengikuti bahasa BROWSER, bukan atribut
 * lang halaman, dan tidak punya opsi untuk memaksa 24 jam. Dua <select> native
 * memberi kendali penuh, tetap tanpa dependency, dan lebih mudah disentuh di HP
 * daripada spinner jam bawaan.
 *
 * Nilai masuk & keluar tetap 'HH:MM' supaya sama dengan <input type="time">.
 */

import { splitTime } from '@/lib/messageTemplate';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

interface TimeSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  'aria-label'?: string;
}

export default function TimeSelect({ id, value, onChange, ...rest }: TimeSelectProps) {
  const { hour, minute } = splitTime(value);

  return (
    <div className="flex items-center gap-1.5">
      {/* min-w menjaga angka tetap terbaca; tanpa ini select menyusut jadi kotak
          kosong saat kolom induknya sempit. */}
      <div className="flex-1 min-w-[4.75rem]">
        <select
          id={id}
          value={hour}
          onChange={(e) => onChange(`${e.target.value}:${minute}`)}
          className="input-modern"
          aria-label={rest['aria-label'] ? `${rest['aria-label']} — jam` : 'Jam'}
        >
          {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
      </div>
      <span className="text-on-surface-variant font-bold shrink-0">:</span>
      <div className="flex-1 min-w-[4.75rem]">
        <select
          value={minute}
          onChange={(e) => onChange(`${hour}:${e.target.value}`)}
          className="input-modern"
          aria-label={rest['aria-label'] ? `${rest['aria-label']} — menit` : 'Menit'}
        >
          {MINUTES.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      <span className="text-[11px] font-semibold text-on-surface-variant shrink-0 ml-0.5">WIB</span>
    </div>
  );
}
