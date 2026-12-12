'use client';

import { Switch } from '@headlessui/react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { toast } from 'sonner';
import StatusPill from '@/components/ui/StatusPill';
import Button from '@/components/ui/Button';
import type { ApplicantStatus } from '@/lib/messageTemplate';
import { GENDER_LABELS } from './ApplicantFilterFields';
import ApplicantAvatar from './ApplicantAvatar';
import { experienceLabel, isScored, relativeDate, scoreBreakdown, scoreTone, type Applicant } from './types';

interface Props {
  applicant: Applicant;
  ktpUrl: string | null;
  scoringUpdating: boolean;
  statusBusy: boolean;
  onToggleScoring: (enabled: boolean) => void;
  onLightbox: (url: string) => void;
  onChangeStatus: (status: ApplicantStatus) => void;
  onOpenAnswers: () => void;
  onOpenBiodata: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const STATUS_ACTIONS: { value: ApplicantStatus; label: string; icon: string; active: string; idle: string }[] = [
  { value: 'interviewing', label: 'Interview', icon: 'event', active: 'bg-amber-500 text-white shadow-md shadow-amber-500/30', idle: 'text-amber-800 ring-amber-300/70 hover:bg-amber-50' },
  { value: 'qualified', label: 'Terima', icon: 'check_circle', active: 'bg-success text-white shadow-md shadow-success/30', idle: 'text-success ring-success/30 hover:bg-success/5' },
  { value: 'rejected', label: 'Tolak', icon: 'cancel', active: 'bg-error text-white shadow-md shadow-error/30', idle: 'text-error ring-error/25 hover:bg-error/5' },
];

const DOCS = [
  { key: 'photo_ktp', label: 'Foto KTP', icon: 'badge', isImage: true },
  { key: 'photo_self', label: 'Foto diri', icon: 'person', isImage: true },
  { key: 'document_cv', label: 'CV', icon: 'description', isImage: false },
  { key: 'document_ijazah', label: 'Ijazah', icon: 'school', isImage: false },
  { key: 'document_transcript', label: 'Transkrip', icon: 'receipt_long', isImage: false },
  { key: 'document_portfolio', label: 'Portofolio', icon: 'folder_special', isImage: false },
] as const;

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="border-t border-outline-variant/30 px-5 py-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export default function ApplicantDetailPanel(p: Props) {
  const a = p.applicant;
  const scored = isScored(a);
  const tone = scoreTone(a.score);
  const certs = Array.isArray(a.document_sertifikat) ? a.document_sertifikat : [];

  const info: { label: string; value: string; href?: string }[] = [
    { label: 'Jenis kelamin', value: (a.gender && GENDER_LABELS[a.gender]) || '-' },
    { label: 'Pendidikan', value: a.education || a.metadata?.education || '-' },
    { label: 'Pengalaman', value: experienceLabel(a) },
    { label: 'Posisi terakhir', value: a.current_job_title || '-' },
    { label: 'Domisili', value: a.address || '-' },
    ...(a.portfolio_url ? [{ label: 'Portofolio', value: a.portfolio_url, href: a.portfolio_url }] : []),
    ...(a.github_url ? [{ label: 'GitHub', value: a.github_url, href: a.github_url }] : []),
  ];

  const docUrl = (key: string) => (key === 'photo_ktp' ? p.ktpUrl : (a.file_urls as Record<string, string | undefined> | undefined)?.[key]) ?? null;

  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-float">
      {/* Profil */}
      <header className="flex items-start gap-4 p-5">
        <button
          type="button"
          className="relative shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default"
          onClick={() => a.file_urls?.photo_self && p.onLightbox(a.file_urls.photo_self)}
          disabled={!a.file_urls?.photo_self}
          aria-label="Perbesar foto"
        >
          <ApplicantAvatar applicant={a} size="lg" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="font-headline text-xl font-extrabold leading-tight text-on-surface">{a.name}</h2>
          <p className="mt-0.5 truncate text-sm font-semibold text-primary">{a.campaign?.title || 'Umum'}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusPill status={a.status} />
            {a.created_at && <span className="text-xs text-outline">Melamar {relativeDate(a.created_at)}</span>}
          </div>
        </div>
      </header>

      {/* Kontak cepat */}
      <div className="grid gap-2 px-5 pb-4">
        <a href={a.phone ? `tel:${a.phone}` : undefined} className={clsx('flex min-h-11 items-center gap-2 rounded-xl px-3 ring-1 ring-outline-variant/50 transition-colors', a.phone ? 'hover:ring-primary/40 hover:text-primary' : 'pointer-events-none opacity-50')}>
          <span className="material-symbols-outlined text-[20px] text-primary">call</span>
          <span className="truncate text-sm font-semibold">{a.phone || 'Tidak ada'}</span>
        </a>
        <a href={a.email ? `mailto:${a.email}` : undefined} className={clsx('flex min-h-11 items-center gap-2 rounded-xl px-3 ring-1 ring-outline-variant/50 transition-colors', a.email ? 'hover:ring-primary/40 hover:text-primary' : 'pointer-events-none opacity-50')}>
          <span className="material-symbols-outlined text-[20px] text-primary">mail</span>
          <span className="truncate text-sm font-semibold">{a.email || 'Tidak ada'}</span>
        </a>
      </div>

      {/* Keputusan — aksi utama HR, ditaruh paling atas */}
      <Section title="Ubah status">
        <div className="grid grid-cols-3 gap-2">
          {STATUS_ACTIONS.map((s) => {
            const current = a.status === s.value;
            return (
              <motion.button
                key={s.value}
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={current || p.statusBusy}
                onClick={() => p.onChangeStatus(s.value)}
                className={clsx(
                  'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold transition-colors disabled:cursor-default',
                  current ? s.active : clsx('bg-white ring-1 ring-inset', s.idle),
                )}
              >
                <span className="material-symbols-outlined text-[20px]">{current ? 'check' : s.icon}</span>
                {s.label}
              </motion.button>
            );
          })}
        </div>
      </Section>

      {/* Info */}
      <Section title="Profil">
        <dl className="divide-y divide-outline-variant/20">
          {info.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4 py-2">
              <dt className="shrink-0 text-sm text-on-surface-variant">{row.label}</dt>
              <dd className="min-w-0 truncate text-right text-sm font-semibold text-on-surface" title={row.value}>
                {row.href ? <a href={row.href} target="_blank" rel="noreferrer" className="text-primary hover:underline">{row.value}</a> : row.value}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* Skor */}
      <Section
        title="Skor kandidat"
        aside={
          <Switch
            checked={a.is_scoring_enabled !== false}
            onChange={p.onToggleScoring}
            disabled={p.scoringUpdating}
            className="group relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-outline-variant transition-colors data-[checked]:bg-primary data-[disabled]:opacity-50"
          >
            <span className="sr-only">Aktifkan penilaian</span>
            <span className="inline-block h-5 w-5 translate-x-1 rounded-full bg-white shadow transition-transform group-data-[checked]:translate-x-6" />
          </Switch>
        }
      >
        {a.is_scoring_enabled !== false ? (
          <div className="space-y-3">
            <div className="flex items-end gap-3">
              <motion.span
                key={a.score}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                className={clsx('font-headline text-5xl font-extrabold leading-none tabular-nums', tone.text)}
              >
                {a.score}
              </motion.span>
              <div className="pb-1">
                <p className="text-xs text-on-surface-variant">dari 100</p>
                <p className={clsx('text-sm font-bold', tone.text)}>{tone.label}</p>
              </div>
            </div>
            {scoreBreakdown(a).map((s, i) => (
              <div key={s.label}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-on-surface-variant">{s.label}</span>
                  <span className="font-bold tabular-nums text-on-surface">{s.val}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-primary/10">
                  <motion.div
                    className="h-full origin-left rounded-full bg-primary"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.min(s.val, 100) / 100 }}
                    transition={{ duration: 1, delay: 0.15 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-outline-variant/60 px-4 py-3 text-sm text-on-surface-variant">
            Penilaian otomatis dinonaktifkan untuk pelamar ini.
          </p>
        )}
        {!scored && a.is_scoring_enabled !== false && <p className="mt-2 text-xs text-outline">Penilaian kampanye ini sedang nonaktif.</p>}
      </Section>

      {/* Dokumen */}
      <Section title="Dokumen & foto">
        <ul className="divide-y divide-outline-variant/20">
          {DOCS.map((doc) => {
            const has = !!(a as unknown as Record<string, unknown>)[doc.key];
            const url = docUrl(doc.key);
            return (
              <li key={doc.key} className={clsx('flex min-h-12 items-center gap-3', !has && 'opacity-45')}>
                <span className="material-symbols-outlined text-[20px] text-primary">{doc.icon}</span>
                <span className="flex-1 text-sm font-medium text-on-surface">{doc.label}</span>
                {!has ? (
                  <span className="text-xs text-outline">Tidak ada</span>
                ) : (
                  <span className="flex items-center gap-1">
                    {doc.isImage && (
                      <button
                        type="button"
                        onClick={() => (url ? p.onLightbox(url) : toast.info('Foto KTP sedang dimuat, coba lagi sebentar.'))}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant hover:bg-primary/5 hover:text-primary"
                        aria-label={`Lihat ${doc.label}`}
                      >
                        <span className="material-symbols-outlined text-[20px]">visibility</span>
                      </button>
                    )}
                    <a
                      href={url ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!url) {
                          e.preventDefault();
                          toast.info('Foto KTP sedang dimuat, coba lagi sebentar.');
                        }
                      }}
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant hover:bg-primary/5 hover:text-primary"
                      aria-label={`Unduh ${doc.label}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">download</span>
                    </a>
                  </span>
                )}
              </li>
            );
          })}
          {certs.length === 0 ? (
            <li className="flex min-h-12 items-center gap-3 opacity-45">
              <span className="material-symbols-outlined text-[20px] text-primary">workspace_premium</span>
              <span className="flex-1 text-sm font-medium text-on-surface">Sertifikat</span>
              <span className="text-xs text-outline">Tidak ada</span>
            </li>
          ) : (
            certs.map((_, idx) => (
              <li key={`cert-${idx}`} className="flex min-h-12 items-center gap-3">
                <span className="material-symbols-outlined text-[20px] text-primary">workspace_premium</span>
                <span className="flex-1 text-sm font-medium text-on-surface">Sertifikat {idx + 1}</span>
                <a
                  href={a.file_urls?.document_sertifikat?.[idx]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant hover:bg-primary/5 hover:text-primary"
                  aria-label={`Unduh sertifikat ${idx + 1}`}
                >
                  <span className="material-symbols-outlined text-[20px]">download</span>
                </a>
              </li>
            ))
          )}
        </ul>
      </Section>

      {/* Aksi */}
      <footer className="flex gap-2 border-t border-outline-variant/30 p-4">
        <Button variant="secondary" icon="quiz" className="min-w-0 flex-1 px-3" onClick={p.onOpenAnswers}>Jawaban</Button>
        <Button icon="description" className="min-w-0 flex-1 px-3" onClick={p.onOpenBiodata}>Biodata</Button>
        <Button variant="secondary" className="w-11 shrink-0 px-0" onClick={p.onEdit} aria-label="Edit pelamar" title="Edit pelamar">
          <span className="material-symbols-outlined text-[20px]">edit</span>
        </Button>
        <Button variant="secondary" className="w-11 shrink-0 px-0 text-error hover:text-error hover:border-error/40" onClick={p.onDelete} aria-label="Hapus pelamar" title="Hapus pelamar">
          <span className="material-symbols-outlined text-[20px]">delete</span>
        </Button>
      </footer>
    </article>
  );
}
