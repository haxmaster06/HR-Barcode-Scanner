import type { HTMLAttributes } from 'react';
import clsx from 'clsx';

interface Props extends HTMLAttributes<HTMLDivElement> {
  /** Kartu yang bisa diklik: terangkat & bayangan menebal saat hover. */
  interactive?: boolean;
}

/** Permukaan standar: putih, melayang (shadow-float), tanpa fill abu. */
export default function Card({ interactive, className, ...rest }: Props) {
  return (
    <div
      className={clsx(
        'bg-white rounded-2xl shadow-float',
        interactive && 'cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-float-hover',
        className,
      )}
      {...rest}
    />
  );
}
