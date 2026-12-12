'use client';

import { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

/** Angka yang "menghitung naik" saat pertama terlihat — untuk KPI. */
export default function CountUp({ value, suffix = '', duration = 1.1 }: { value: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const format = (n: number) => Math.round(n).toLocaleString('id-ID') + suffix;

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = format(value);
      return;
    }
    const from = Number(el.dataset.last ?? 0);
    el.dataset.last = String(value);
    const controls = animate(from, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (n) => (el.textContent = format(n)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- format bergantung pada suffix saja
  }, [value, inView, reduce, duration, suffix]);

  return (
    <span ref={ref} className="tabular-nums">
      {format(0)}
    </span>
  );
}
