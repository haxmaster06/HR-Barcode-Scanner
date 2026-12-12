'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import ConfirmProvider from '@/components/ui/ConfirmProvider';

/** Provider global: hormati prefers-reduced-motion, toast (sonner), dialog konfirmasi. */
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ConfirmProvider>{children}</ConfirmProvider>
      <Toaster
        position="top-center"
        closeButton
        toastOptions={{
          classNames: {
            toast: '!rounded-2xl !border-0 !shadow-float-hover !font-body',
            title: '!font-bold !text-on-surface',
            description: '!text-on-surface-variant',
          },
        }}
      />
    </MotionConfig>
  );
}
