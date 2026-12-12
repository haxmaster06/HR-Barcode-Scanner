'use client';

import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';

import { formatHari, formatTanggal, parseDateInput } from '@/lib/messageTemplate';

/**
 * Pemilih tanggal: satu tombol yang membuka kalender berbahasa Indonesia.
 *
 * <input type="date"> tidak dipakai karena Chrome merender urutannya (mm/dd/yyyy)
 * mengikuti bahasa BROWSER dan itu tidak bisa dipaksa lewat atribut apa pun.
 * Kalender react-day-picker memakai date-fns + locale `id` yang memang sudah
 * dipakai di halaman Audit Log dan SessionTimeline.
 *
 * Nilai masuk & keluar tetap 'YYYY-MM-DD' supaya sama dengan <input type="date">.
 */

interface DateSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Larang tanggal yang sudah lewat — undangan interview ke masa lalu selalu salah. */
  disablePast?: boolean;
}

export default function DateSelect({ id, value, onChange, disablePast = true }: DateSelectProps) {
  const selected = parseDateInput(value) ?? undefined;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <Popover className="relative">
      <PopoverButton
        id={id}
        className="input-modern flex w-full items-center justify-between gap-2 text-left"
      >
        <span className={selected ? 'font-semibold text-on-surface' : 'font-normal text-on-surface-variant'}>
          {selected ? `${formatHari(selected)}, ${formatTanggal(selected)}` : 'Pilih tanggal…'}
        </span>
        <span className="material-symbols-outlined shrink-0 text-[18px] text-on-surface-variant">
          calendar_month
        </span>
      </PopoverButton>

      {/* anchor memakai portal, jadi kalender tidak terpotong oleh modal yang
          punya overflow-y-auto. */}
      <PopoverPanel
        anchor={{ to: 'bottom start', gap: 6 }}
        className="hbm-daypicker z-[100] rounded-2xl border border-outline-variant/25 bg-surface-container-lowest p-3 shadow-2xl"
      >
        {({ close }) => (
          <DayPicker
            mode="single"
            locale={localeId}
            selected={selected}
            defaultMonth={selected}
            disabled={disablePast ? { before: today } : undefined}
            onSelect={(d) => {
              if (!d) return;
              onChange(format(d, 'yyyy-MM-dd'));
              close();
            }}
            showOutsideDays
          />
        )}
      </PopoverPanel>
    </Popover>
  );
}
