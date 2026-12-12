'use client';

import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import clsx from 'clsx';

export interface SelectOption {
  value: string;
  label: string;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  className?: string;
}

/** Dropdown putih bergaris tipis (Headless Listbox) — pengganti <select> native di filter & form dashboard. */
export default function Select({ value, onChange, options, ariaLabel, className }: Props) {
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <Listbox value={value} onChange={onChange}>
      <ListboxButton
        aria-label={ariaLabel}
        className={clsx(
          'group flex w-full min-h-11 items-center justify-between gap-2 rounded-xl border border-outline-variant/50 bg-white px-3.5 text-left type-body font-medium text-on-surface transition-all hover:border-outline-variant focus:outline-none data-[focus]:border-primary data-[focus]:ring-[3.5px] data-[focus]:ring-primary/12 data-[open]:border-primary',
          className,
        )}
      >
        <span className="truncate">{current?.label}</span>
        <span className="material-symbols-outlined text-[20px] text-outline transition-transform duration-200 group-data-[open]:rotate-180">expand_more</span>
      </ListboxButton>
      <ListboxOptions
        anchor={{ to: 'bottom start', gap: 6 }}
        transition
        className="z-[70] w-[var(--button-width)] max-h-72 overflow-y-auto rounded-xl bg-white p-1.5 shadow-float-hover ring-1 ring-outline-variant/30 focus:outline-none origin-top transition duration-150 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
      >
        {options.map((o) => (
          <ListboxOption
            key={o.value}
            value={o.value}
            className="group flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 type-body text-on-surface data-[focus]:bg-primary/6 data-[selected]:font-bold data-[selected]:text-primary"
          >
            <span className="material-symbols-outlined invisible text-[18px] group-data-[selected]:visible">check</span>
            <span className="truncate">{o.label}</span>
          </ListboxOption>
        ))}
      </ListboxOptions>
    </Listbox>
  );
}
