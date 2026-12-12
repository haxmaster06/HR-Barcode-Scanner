import type { ReactNode } from 'react';

/** Keadaan kosong yang memberi arah: ikon, kalimat jelas, dan (opsional) satu aksi. */
export default function EmptyState({ icon, title, description, action }: { icon: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center hbm-reveal">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/8 text-primary">
        <span className="material-symbols-outlined text-[32px]">{icon}</span>
      </span>
      <p className="font-headline type-heading font-extrabold text-on-surface">{title}</p>
      {description && <p className="mt-1 max-w-xs type-body text-on-surface-variant">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
