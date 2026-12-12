import clsx from 'clsx';

/** Placeholder memuat — kilau tipis di atas putih (bukan blok abu). */
export default function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('hbm-skeleton rounded-xl', className)} aria-hidden />;
}
