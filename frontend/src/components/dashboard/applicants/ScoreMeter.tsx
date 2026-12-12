'use client';

import { motion } from 'framer-motion';
import clsx from 'clsx';
import { scoreTone } from './types';

/** Bar skor ringkas (angka + batang) — batang tumbuh dengan scaleX (murah di HP). */
export default function ScoreMeter({ score, className }: { score: number; className?: string }) {
  const tone = scoreTone(score);
  return (
    <div className={clsx('flex items-center gap-2', className)} title={tone.label}>
      <span className={clsx('w-7 text-right md:w-9 font-headline type-body font-extrabold tabular-nums', tone.text)}>{score}</span>
      <span className="h-1.5 w-10 overflow-hidden md:w-14 rounded-full bg-primary/10">
        <motion.span
          className={clsx('block h-full origin-left rounded-full', tone.bar)}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.min(score, 100) / 100 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </span>
    </div>
  );
}
