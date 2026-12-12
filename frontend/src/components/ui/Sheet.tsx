'use client';

import { Fragment, useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import clsx from 'clsx';
import { springSoft } from '@/lib/motion';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  /** Teks kecil di bawah judul. */
  description?: ReactNode;
  /** Area aksi menempel di bawah (tombol simpan/batal). */
  footer?: ReactNode;
  /** Lebar modal di desktop. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  children: ReactNode;
}

const WIDTHS = { sm: 'md:max-w-sm', md: 'md:max-w-lg', lg: 'md:max-w-2xl', xl: 'md:max-w-4xl', '2xl': 'md:max-w-6xl' };

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return desktop;
}

/**
 * Overlay serbaguna: bottom-sheet di HP (bisa ditarik ke bawah untuk menutup),
 * modal tengah di desktop. Pengganti overlay `fixed inset-0` buatan sendiri.
 */
export default function Sheet({ open, onClose, title, description, footer, size = 'md', children }: Props) {
  const desktop = useIsDesktop();
  const drag = useDragControls();
  // Tarik-tutup hanya dari pegangan/header, supaya scroll & kontrol di isi tetap normal.
  const startDrag = (e: PointerEvent) => !desktop && drag.start(e);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <Dialog static open onClose={onClose} className="relative z-[60]">
          <motion.div
            className="fixed inset-0 bg-on-surface/40 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden
          />
          <div className="fixed inset-0 flex items-end justify-center md:items-center md:p-6">
            <DialogPanel as={Fragment}>
            <motion.div
              initial={desktop ? { opacity: 0, scale: 0.94, y: 16 } : { y: '100%' }}
              animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
              exit={desktop ? { opacity: 0, scale: 0.96, y: 8 } : { y: '100%' }}
              transition={springSoft}
              drag={desktop ? false : 'y'}
              dragControls={drag}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={onDragEnd}
              className={clsx(
                'relative flex w-full flex-col bg-white shadow-float-hover max-h-[92dvh] rounded-t-3xl md:rounded-3xl md:max-h-[86dvh]',
                WIDTHS[size],
              )}
            >
              {/* Pegangan tarik (HP) */}
              <div className="flex justify-center pt-3 pb-1 md:hidden touch-none cursor-grab" onPointerDown={startDrag} aria-hidden>
                <span className="h-1.5 w-10 rounded-full bg-outline-variant" />
              </div>

              {(title || description) && (
                <div className="flex items-start gap-3 px-5 pt-2 pb-3 md:px-6 md:pt-6 touch-none md:touch-auto" onPointerDown={startDrag}>
                  <div className="min-w-0 flex-1">
                    {title && <DialogTitle className="font-headline text-lg font-extrabold text-on-surface">{title}</DialogTitle>}
                    {description && <p className="mt-1 text-sm text-on-surface-variant">{description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup"
                    className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-primary/5 hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[22px]">close</span>
                  </button>
                </div>
              )}

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 md:px-6 md:pb-6">
                {children}
              </div>

              {footer && (
                <div className="flex gap-2 border-t border-outline-variant/30 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
                  {footer}
                </div>
              )}
            </motion.div>
            </DialogPanel>
          </div>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
