'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Button from './Button';
import { springSoft } from '@/lib/motion';

interface Props {
  count: number;
  onClear: () => void;
  onDelete: () => void;
  loading?: boolean;
}

/** Bilah aksi massal melayang — di HP tepat di atas bottom nav, di desktop pojok kanan bawah. */
export default function BulkBar({ count, onClear, onDelete, loading }: Props) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          className="fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.5rem)] z-40 flex items-center gap-3 rounded-2xl bg-inverse-surface px-4 py-3 text-inverse-on-surface shadow-float-hover md:inset-x-auto md:bottom-6 md:right-8 md:min-w-[24rem]"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={springSoft}
          role="region"
          aria-label="Aksi untuk item terpilih"
        >
          <span className="type-body font-bold tabular-nums">{count} dipilih</span>
          <button onClick={onClear} className="min-h-9 px-2 type-body font-semibold text-inverse-on-surface/70 underline underline-offset-2 hover:text-inverse-on-surface">
            Batal
          </button>
          <Button variant="danger" size="sm" icon="delete_sweep" loading={loading} onClick={onDelete} className="ml-auto">
            Hapus
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
