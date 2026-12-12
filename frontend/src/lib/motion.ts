/**
 * Preset gerak Framer Motion — dipakai lintas komponen supaya "rasa" animasi seragam.
 * Hanya konstanta; reduced-motion ditangani global oleh <MotionConfig reducedMotion="user">.
 */

/** Indikator aktif, chip, tombol: cepat & tegas, tanpa memantul berlebihan. */
export const springSnappy = { type: 'spring', stiffness: 500, damping: 35 } as const;

/** Panel, sheet, kartu yang membesar: lebih berat, terasa "melayang". */
export const springSoft = { type: 'spring', stiffness: 260, damping: 28 } as const;
