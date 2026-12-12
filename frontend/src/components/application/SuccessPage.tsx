'use client';

import { motion } from 'framer-motion';

const NEXT_STEPS = [
  { icon: 'fact_check', title: 'Tim HR meninjau lamaran', desc: 'Profil & dokumen Anda dicocokkan dengan kebutuhan posisi.' },
  { icon: 'chat', title: 'Dihubungi lewat WhatsApp', desc: 'Jika lolos, undangan interview dikirim ke nomor yang Anda isi.' },
  { icon: 'handshake', title: 'Interview & keputusan', desc: 'Hasil akhir juga diinformasikan lewat WhatsApp.' },
];

/** Konfeti kecil memancar dari tanda centang — hanya transform & opacity. */
function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 14 }).map((_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const dist = 70 + (i % 3) * 16;
        return (
          <motion.span
            key={i}
            className={i % 3 === 0 ? 'absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full bg-primary' : i % 3 === 1 ? 'absolute left-1/2 top-1/2 h-2 w-2 rounded-full bg-success' : 'absolute left-1/2 top-1/2 h-2 w-2 rounded-sm bg-amber-500'}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, scale: [0, 1.2, 0.8], opacity: [1, 1, 0] }}
            transition={{ duration: 1, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </span>
  );
}

export default function SuccessPage() {
  return (
    <div className="mx-auto w-full max-w-lg text-center">
      <div className="relative mx-auto mb-8 h-28 w-28">
        <Burst />
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="flex h-28 w-28 items-center justify-center rounded-full bg-success shadow-xl shadow-success/30"
        >
          <svg viewBox="0 0 52 52" className="h-14 w-14" fill="none" stroke="white" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path d="M14 27 L22.5 35.5 L39 18" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.3, ease: 'easeOut' }} />
          </svg>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.5 }}>
        <h1 className="type-display text-on-surface">Lamaran terkirim!</h1>
        <p className="mt-3 type-body text-on-surface-variant">Terima kasih. Data Anda sudah kami terima dengan aman — Anda boleh menutup halaman ini.</p>
      </motion.div>

      <ol className="mt-8 rounded-2xl bg-white p-5 text-left shadow-float">
        <p className="mb-3 type-overline text-on-surface-variant">Apa selanjutnya</p>
        {NEXT_STEPS.map((s, i) => (
          <motion.li
            key={s.title}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 + i * 0.12 }}
            className="flex gap-3 border-b border-outline-variant/25 py-3 last:border-0"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <span className="material-symbols-outlined">{s.icon}</span>
            </span>
            <span>
              <span className="block type-heading text-on-surface">{s.title}</span>
              <span className="block type-meta text-on-surface-variant">{s.desc}</span>
            </span>
          </motion.li>
        ))}
      </ol>

      <a href="https://hbmcorp.co.id" className="mt-6 inline-flex min-h-12 items-center gap-1 type-body font-bold text-primary underline-offset-4 hover:underline">
        Kenali HBM Corporation <span className="material-symbols-outlined text-[18px]">arrow_outward</span>
      </a>
    </div>
  );
}
