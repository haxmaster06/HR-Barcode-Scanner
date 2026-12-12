'use client';

import { useId } from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { springSnappy } from '@/lib/motion';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

/** Pilihan tunggal 2–4 opsi; indikator aktif meluncur antar opsi. */
export default function SegmentedControl<T extends string>({ options, value, onChange, ariaLabel, className }: Props<T>) {
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={clsx('flex gap-1 p-1 rounded-xl border border-outline-variant/50 bg-white', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={clsx(
              'relative flex-1 min-h-11 whitespace-nowrap px-3 rounded-lg type-body font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary',
              active ? 'text-on-primary' : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {active && (
              <motion.span
                layoutId={`segment-${id}`}
                transition={springSnappy}
                className="absolute inset-0 rounded-lg bg-primary shadow-md shadow-primary/25"
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
