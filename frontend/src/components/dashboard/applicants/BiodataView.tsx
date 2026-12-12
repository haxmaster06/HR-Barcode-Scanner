'use client';

import { Switch } from '@headlessui/react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import Button from '@/components/ui/Button';
import StatusPill from '@/components/ui/StatusPill';
import { springSoft } from '@/lib/motion';
import { GENDER_LABELS } from './ApplicantFilterFields';
import ApplicantAvatar from './ApplicantAvatar';
import { experienceLabel, formatDate, scoreBreakdown, scoreTone, type Applicant } from './types';

interface Props {
  applicant: Applicant | null;
  ktpUrl: string | null;
  scoringUpdating: boolean;
  onToggleScoring: (enabled: boolean) => void;
  onLightbox: (url: string) => void;
  onClose: () => void;
}

function Heading({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 border-b border-outline-variant/40 pb-2 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
      <span className="material-symbols-outlined text-[16px] text-primary">{icon}</span>
      {children}
    </h2>
  );
}

/** Biodata lengkap layar penuh — juga tata letak cetak / simpan PDF. */
export default function BiodataView({ applicant: a, ktpUrl, scoringUpdating, onToggleScoring, onLightbox, onClose }: Props) {
  const docs = a
    ? [
        { href: a.file_urls?.document_cv, show: !!a.document_cv, label: 'CV / Resume', icon: 'description' },
        { href: a.file_urls?.document_ijazah, show: !!a.document_ijazah, label: 'Ijazah terakhir', icon: 'school' },
        { href: a.file_urls?.document_transcript, show: !!a.document_transcript, label: 'Transkrip nilai', icon: 'receipt_long' },
        { href: a.file_urls?.document_portfolio, show: !!a.document_portfolio, label: 'Portofolio', icon: 'folder_special' },
        ...(a.document_sertifikat ?? []).map((_, i) => ({ href: a.file_urls?.document_sertifikat?.[i], show: true, label: `Sertifikat ${i + 1}`, icon: 'workspace_premium' })),
      ].filter((d) => d.show)
    : [];

  return (
    <motion.div
      className="fixed inset-0 z-[100] overflow-y-auto bg-surface print:static print:inset-auto print:overflow-visible print:bg-white"
      initial={{ y: '6%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={springSoft}
    >
      {/* Bilah kontrol */}
      <div className="sticky top-0 z-10 border-b border-outline-variant/30 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <Button variant="ghost" icon="arrow_back" onClick={onClose}>Kembali</Button>
          <Button icon="print" onClick={() => window.print()}>Cetak / PDF</Button>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-6 md:py-10 print:max-w-none print:p-0">
        {!a ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
            <span className="material-symbols-outlined animate-spin text-4xl text-primary">progress_activity</span>
            <p className="text-sm font-semibold text-on-surface">Memuat profil kandidat…</p>
          </div>
        ) : (
          <article className="rounded-3xl bg-white p-5 shadow-float md:p-10 print:rounded-none print:p-0 print:shadow-none">
            {/* Kepala */}
            <header className="flex flex-col gap-6 border-b-2 border-outline-variant/40 pb-8 sm:flex-row sm:items-center sm:justify-between print:pb-5">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  className="shrink-0 rounded-2xl disabled:cursor-default"
                  disabled={!a.file_urls?.photo_self}
                  onClick={() => a.file_urls?.photo_self && onLightbox(a.file_urls.photo_self)}
                  aria-label="Perbesar foto"
                >
                  <ApplicantAvatar applicant={a} size="lg" className="sm:h-24 sm:w-24" />
                </button>
                <div className="min-w-0">
                  <h1 className="font-headline text-2xl font-extrabold leading-tight text-on-surface">{a.name}</h1>
                  <p className="mt-1 text-sm font-bold text-primary">{a.campaign?.title || 'Pelamar umum'}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-on-surface-variant">
                    <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">mail</span>{a.email || '-'}</span>
                    <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">call</span>{a.phone || '-'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                {a.is_scoring_enabled !== false ? (
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">Skor total</p>
                    <p className={clsx('font-headline text-5xl font-extrabold leading-none tabular-nums', scoreTone(a.score).text)}>
                      {a.score}<span className="text-lg text-outline">/100</span>
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-outline-variant/60 px-3 py-2 text-xs font-semibold text-on-surface-variant print:hidden">Penilaian nonaktif</p>
                )}
                <label className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant print:hidden">
                  Penilaian
                  <Switch
                    checked={a.is_scoring_enabled !== false}
                    onChange={onToggleScoring}
                    disabled={scoringUpdating}
                    className="group relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full bg-outline-variant transition-colors data-[checked]:bg-primary data-[disabled]:opacity-50"
                  >
                    <span className="inline-block h-4 w-4 translate-x-1 rounded-full bg-white shadow transition-transform group-data-[checked]:translate-x-6" />
                  </Switch>
                </label>
              </div>
            </header>

            <div className="mt-8 grid gap-10 lg:grid-cols-3 print:mt-5 print:gap-6">
              <div className="space-y-10 lg:col-span-2 print:space-y-6">
                <section>
                  <Heading icon="person">Ringkasan profil</Heading>
                  <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                    {[
                      { l: 'Tempat, tanggal lahir', v: `${a.birth_place || '-'}, ${formatDate(a.birth_date)}` },
                      { l: 'Jenis kelamin', v: (a.gender && GENDER_LABELS[a.gender]) || '-' },
                      { l: 'Pendidikan', v: a.education || '-' },
                      { l: 'Jurusan', v: a.graduation_major || '-' },
                      { l: 'Pengalaman', v: experienceLabel(a) },
                      { l: 'Posisi terakhir', v: a.current_job_title || '-' },
                      { l: 'Alamat domisili', v: a.address || '-' },
                      ...(a.portfolio_url ? [{ l: 'Portofolio', v: a.portfolio_url, link: true }] : []),
                      ...(a.github_url ? [{ l: 'GitHub', v: a.github_url, link: true }] : []),
                    ].map((row) => (
                      <div key={row.l} className="break-inside-avoid">
                        <dt className="text-xs text-on-surface-variant">{row.l}</dt>
                        <dd className="mt-0.5 break-words text-sm font-semibold text-on-surface">
                          {'link' in row ? <a href={row.v} target="_blank" rel="noreferrer" className="text-primary hover:underline">{row.v}</a> : row.v}
                        </dd>
                      </div>
                    ))}
                    <div>
                      <dt className="text-xs text-on-surface-variant">Status</dt>
                      <dd className="mt-1"><StatusPill status={a.status} /></dd>
                    </div>
                  </dl>
                </section>

                {a.is_scoring_enabled !== false && (
                  <section>
                    <Heading icon="analytics">Analisis kompetensi</Heading>
                    <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                      {scoreBreakdown(a).map((s) => (
                        <div key={s.label} className="break-inside-avoid">
                          <div className="mb-1 flex justify-between text-sm">
                            <span className="text-on-surface-variant">{s.label}</span>
                            <span className="font-bold tabular-nums">{s.val}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-primary/10 print:border print:border-outline-variant">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(s.val, 100)}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <section className="print:hidden">
                <Heading icon="verified">Dokumen</Heading>
                {a.photo_ktp && (
                  <button
                    type="button"
                    onClick={() => ktpUrl && onLightbox(ktpUrl)}
                    className="group relative mb-4 flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl ring-1 ring-outline-variant/50"
                    aria-label="Perbesar foto KTP"
                  >
                    {ktpUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- blob URL hasil dekripsi
                      <img src={ktpUrl} alt="KTP" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <span className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
                        <span className="material-symbols-outlined animate-spin text-[18px] text-primary">progress_activity</span>
                        Memuat KTP…
                      </span>
                    )}
                  </button>
                )}
                {docs.length > 0 ? (
                  <ul className="divide-y divide-outline-variant/25">
                    {docs.map((d) => (
                      <li key={d.label}>
                        <a href={d.href} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-3 text-sm font-semibold text-on-surface hover:text-primary">
                          <span className="material-symbols-outlined text-[20px] text-primary">{d.icon}</span>
                          <span className="flex-1">{d.label}</span>
                          <span className="material-symbols-outlined text-[18px] text-outline">download</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl border border-dashed border-outline-variant/60 px-4 py-3 text-sm text-on-surface-variant">Tidak ada dokumen pendukung.</p>
                )}
              </section>
            </div>
          </article>
        )}
      </div>
    </motion.div>
  );
}
