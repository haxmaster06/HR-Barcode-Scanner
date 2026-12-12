import clsx from 'clsx';

/** Label & warna semantik status pelamar (standar: pending=primary, interview=amber, diterima=hijau, ditolak=merah). */
export const STATUS_META: Record<string, { label: string; className: string; dot: string }> = {
  pending: { label: 'Baru', className: 'bg-primary/8 text-primary ring-primary/20', dot: 'bg-primary' },
  interviewing: { label: 'Interview', className: 'bg-amber-50 text-amber-800 ring-amber-300/60', dot: 'bg-amber-500' },
  qualified: { label: 'Diterima', className: 'bg-success/8 text-success ring-success/25', dot: 'bg-success' },
  rejected: { label: 'Ditolak', className: 'bg-error/8 text-error ring-error/20', dot: 'bg-error' },
};

export default function StatusPill({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_META[status] ?? { label: status || '-', className: 'bg-white text-on-surface-variant ring-outline-variant/50', dot: 'bg-outline' };
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 type-meta font-bold ring-1 ring-inset', meta.className, className)}>
      <span className={clsx('h-1.5 w-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}
