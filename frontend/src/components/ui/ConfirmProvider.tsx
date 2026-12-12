'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import Sheet from './Sheet';
import Button from './Button';

export interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 'danger' untuk aksi yang menghapus/tidak bisa dibatalkan. */
  tone?: 'primary' | 'danger';
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/**
 * Pengganti `window.confirm()` & konfirmasi SweetAlert — satu gaya di semua halaman.
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: 'Hapus pelamar?', tone: 'danger' }))) return;
 */
export function useConfirm(): ConfirmFn {
  const fn = useContext(ConfirmContext);
  if (!fn) throw new Error('useConfirm harus dipakai di dalam <ConfirmProvider>');
  return fn;
}

export default function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    resolver.current?.(false); // dialog sebelumnya (kalau ada) dianggap batal
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  };

  const danger = options?.tone === 'danger';

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Sheet
        open={options !== null}
        onClose={() => settle(false)}
        size="sm"
        title={
          options && (
            <span className="flex items-center gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${danger ? 'bg-error/10 text-error' : 'bg-primary/10 text-primary'}`}>
                <span className="material-symbols-outlined text-[22px]">{danger ? 'warning' : 'help'}</span>
              </span>
              {options.title}
            </span>
          )
        }
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => settle(false)}>
              {options?.cancelLabel ?? 'Batal'}
            </Button>
            <Button variant={danger ? 'danger' : 'primary'} className="flex-1" onClick={() => settle(true)} autoFocus>
              {options?.confirmLabel ?? 'Ya, lanjutkan'}
            </Button>
          </>
        }
      >
        {options?.message && <div className="type-body leading-relaxed text-on-surface-variant">{options.message}</div>}
      </Sheet>
    </ConfirmContext.Provider>
  );
}
