'use client';

import { motion } from 'framer-motion';
import clsx from 'clsx';
import { springSnappy } from '@/lib/motion';

export interface ChipOption<T extends string | number> {
  value: T;
  label: string;
}

interface Props<T extends string | number> {
  options: ChipOption<T>[];
  selected: T[];
  onChange: (selected: T[]) => void;
  ariaLabel: string;
}

/** Multi-pilih berbentuk chip toggle. Urutan hasil mengikuti urutan `options`. */
export default function ChipGroup<T extends string | number>({ options, selected, onChange, ariaLabel }: Props<T>) {
  const toggle = (v: T) =>
    onChange(options.map((o) => o.value).filter((x) => (x === v ? !selected.includes(v) : selected.includes(x))));

  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <motion.button
            key={o.value}
            type="button"
            layout
            aria-pressed={on}
            onClick={() => toggle(o.value)}
            whileTap={{ scale: 0.9 }}
            transition={springSnappy}
            className={clsx(
              'inline-flex items-center gap-1 min-h-11 px-3.5 rounded-full border type-body font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary',
              on
                ? 'bg-primary border-primary text-on-primary shadow-md shadow-primary/25'
                : 'bg-white border-outline-variant/60 text-on-surface-variant hover:border-primary/50 hover:text-primary',
            )}
          >
            {on && (
              <motion.span
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={springSnappy}
                className="material-symbols-outlined text-[16px] -ml-1"
              >
                check
              </motion.span>
            )}
            {o.label}
          </motion.button>
        );
      })}
    </div>
  );
}
