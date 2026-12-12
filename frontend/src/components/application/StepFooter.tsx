'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

interface Props {
  onBack: () => void;
  onNext: () => void;
  backHidden?: boolean;
  backLabel?: string;
  nextLabel: string;
  nextIcon?: string;
  loading?: boolean;
  /** Lebar konten (Step 4 lebih lebar). */
  wide?: boolean;
  /** Aksi tambahan di antara Kembali & Lanjut (mis. lompat ke tahap terakhir). */
  extra?: ReactNode;
}

/** Bilah navigasi form kandidat — menempel di bawah (zona jempol), aman untuk notch/home bar. */
export default function StepFooter({ onBack, onNext, backHidden, backLabel = 'Kembali', nextLabel, nextIcon = 'arrow_forward', loading, wide, extra }: Props) {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/30 bg-white/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
      <div className={clsx('mx-auto flex items-center gap-2', wide ? 'max-w-5xl' : 'max-w-2xl')}>
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className={clsx(
            'flex min-h-14 items-center gap-1.5 rounded-2xl px-3 type-body font-semibold text-on-surface-variant transition-colors hover:text-primary active:bg-primary/5',
            backHidden && 'invisible',
          )}
        >
          <span className="material-symbols-outlined">arrow_back</span>
          <span className="max-sm:sr-only">{backLabel}</span>
        </button>
        {extra}
        <motion.button
          type="button"
          onClick={onNext}
          disabled={loading}
          whileTap={{ scale: 0.97 }}
          className="ml-auto flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-6 type-heading text-on-primary shadow-lg shadow-primary/30 transition-colors hover:bg-primary-dim disabled:opacity-70 sm:flex-none sm:px-10"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined animate-spin">progress_activity</span>
              Memproses…
            </>
          ) : (
            <>
              {nextLabel}
              <span className="material-symbols-outlined">{nextIcon}</span>
            </>
          )}
        </motion.button>
      </div>
    </footer>
  );
}
