'use client';

import { Fragment } from 'react';
import { Dialog, DialogPanel } from '@headlessui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { springSoft } from '@/lib/motion';

/** Perbesar foto (KTP / foto diri). Klik di mana saja atau Esc untuk menutup. */
export default function Lightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {src && (
        <Dialog static open onClose={onClose} className="relative z-[120]">
          <motion.div
            className="fixed inset-0 bg-slate-950/90 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-hidden
          />
          <div className="fixed inset-0 flex cursor-zoom-out items-center justify-center p-4" onClick={onClose}>
            <DialogPanel as={Fragment}>
              <motion.img
                src={src}
                alt="Pratinjau dokumen"
                initial={{ opacity: 0, scale: 0.85, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={springSoft}
                className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
              />
            </DialogPanel>
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition-colors hover:bg-white/35"
              aria-label="Tutup"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
