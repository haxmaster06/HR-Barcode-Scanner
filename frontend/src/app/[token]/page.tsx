'use client';

import Image from 'next/image';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import StatusScreen, { StatusLink } from '@/components/application/StatusScreen';
import { useAuditTracker } from '@/hooks/useAuditTracker';
import { useSearchParams } from 'next/navigation';

export default function LandingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const searchParams = useSearchParams();
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isExpired, setIsExpired] = useState(false);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [descOpen, setDescOpen] = useState(false);
  const { trackEvent } = useAuditTracker(token);

  useEffect(() => {
    const fetchCampaign = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns/${token}`);
        if (response.ok) {
          const result = await response.json();
          setCampaign(result.data);
          
          if (searchParams.get('ref') === 'qr') {
            trackEvent('qr_scan');
          } else {
            trackEvent('campaign_view');
          }
        } else if (response.status === 410) {
          setIsExpired(true);
        } else if (response.status === 503) {
          const result = await response.json();
          setIsMaintenance(true);
          setMaintenanceMessage(result.message || 'Sistem sedang dalam perbaikan.');
        }
      } catch (err) {
        console.error('Failed to fetch campaign:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaign();
  }, [token, trackEvent]);

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-lg flex-col gap-4 px-5 pt-16">
        <div className="hbm-skeleton mx-auto h-10 w-32 rounded-xl" />
        <div className="hbm-skeleton h-10 w-3/4 rounded-xl" />
        <div className="hbm-skeleton h-5 w-1/2 rounded-lg" />
        <div className="hbm-skeleton h-52 rounded-2xl" />
      </main>
    );
  }

  if (isMaintenance) {
    return (
      <StatusScreen
        icon="construction"
        tone="amber"
        title="Sedang dalam perbaikan"
        actions={
          <button onClick={() => window.location.reload()} className="flex min-h-12 items-center gap-1 type-body font-bold text-primary">
            <span className="material-symbols-outlined">refresh</span>
            Coba lagi
          </button>
        }
      >
        {maintenanceMessage}
      </StatusScreen>
    );
  }

  if (isExpired) {
    return (
      <StatusScreen icon="timer_off" tone="error" title="Tautan sudah kedaluwarsa" actions={<StatusLink href="https://hbmcorp.co.id">Ke website HBM Corporation</StatusLink>}>
        Masa berlaku QR code untuk lowongan ini sudah berakhir.
      </StatusScreen>
    );
  }

  if (!campaign) {
    return (
      <StatusScreen icon="link_off" title="Lowongan tidak ditemukan" actions={<StatusLink href="https://hbmcorp.co.id">Ke website HBM Corporation</StatusLink>}>
        Tautan mungkin salah atau lowongan sudah dihapus. Pastikan Anda memindai QR code yang benar.
      </StatusScreen>
    );
  }

  const isClosed = campaign.status === 'closed';
  const isPaused = campaign.status === 'paused';
  const isInactive = isClosed || isPaused;

  const facts = [
    campaign.seniority && { icon: 'trending_up', label: 'Level', value: campaign.seniority },
    campaign.min_education && { icon: 'school', label: 'Pendidikan minimal', value: campaign.min_education.name },
    campaign.target_salary && { icon: 'payments', label: 'Kisaran gaji', value: campaign.target_salary },
    campaign.closed_at && {
      icon: 'event',
      label: 'Batas pendaftaran',
      value: new Date(campaign.closed_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    },
  ].filter(Boolean) as { icon: string; label: string; value: string }[];

  const fade = (i: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] as const } });

  return (
    <main className="min-h-[100dvh] bg-surface pb-32 text-on-surface">
      <div className="mx-auto max-w-lg px-5 pt-8">
        <motion.div {...fade(0)} className="mb-8 flex justify-center">
          <Image src="/logo-hbm-corp.png" alt="HBM Corporation" width={150} height={50} className="h-auto w-32" priority />
        </motion.div>

        {/* Judul lowongan */}
        <motion.header {...fade(1)}>
          {campaign.priority === 'high' && !isInactive && (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 type-meta font-bold text-error ring-1 ring-inset ring-error/30">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
              Segera dibutuhkan
            </span>
          )}
          <h1 className="type-display text-on-surface">{campaign.title}</h1>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 type-body text-on-surface-variant">
            {campaign.department && (
              <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[18px] text-primary">apartment</span>{campaign.department}</span>
            )}
            {campaign.location && (
              <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[18px] text-primary">location_on</span>{campaign.location}</span>
            )}
          </p>
        </motion.header>

        {/* Fakta penting */}
        {facts.length > 0 && (
          <motion.dl {...fade(2)} className="mt-6 rounded-2xl bg-white px-5 py-1 shadow-float">
            {facts.map((f) => (
              <div key={f.label} className="flex items-center gap-3 border-b border-outline-variant/25 py-3 last:border-0">
                <span className="material-symbols-outlined text-[22px] text-primary">{f.icon}</span>
                <dt className="flex-1 type-body text-on-surface-variant">{f.label}</dt>
                <dd className="text-right type-body font-bold text-on-surface">{f.value}</dd>
              </div>
            ))}
          </motion.dl>
        )}

        {/* Deskripsi — bisa dibuka penuh */}
        {campaign.description && (
          <motion.section {...fade(3)} className="mt-5 rounded-2xl bg-white p-5 shadow-float">
            <h2 className="type-overline text-on-surface-variant">Tentang posisi</h2>
            <p className={`mt-2 whitespace-pre-line type-body text-on-surface ${descOpen ? '' : 'line-clamp-4'}`}>{campaign.description}</p>
            {campaign.description.length > 180 && (
              <button onClick={() => setDescOpen(!descOpen)} className="mt-1 min-h-11 type-body font-bold text-primary">
                {descOpen ? 'Tampilkan lebih sedikit' : 'Baca selengkapnya'}
              </button>
            )}
          </motion.section>
        )}

        {/* Persiapan — supaya kandidat tidak berhenti di tengah form */}
        {!isInactive && (
          <motion.section {...fade(4)} className="mt-5 rounded-2xl bg-white p-5 shadow-float">
            <h2 className="type-overline text-on-surface-variant">Siapkan sebelum mulai</h2>
            <ul className="mt-3 space-y-2.5">
              {[
                { icon: 'badge', text: 'Foto KTP (wajib)' },
                { icon: 'face', text: 'Foto diri / pasfoto (wajib)' },
                { icon: 'description', text: 'CV, ijazah, sertifikat (opsional)' },
                { icon: 'schedule', text: 'Sekitar 10 menit — isian tersimpan otomatis' },
              ].map((it) => (
                <li key={it.text} className="flex items-center gap-3 type-body text-on-surface">
                  <span className="material-symbols-outlined text-[20px] text-success">{it.icon}</span>
                  {it.text}
                </li>
              ))}
            </ul>
          </motion.section>
        )}
      </div>

      {/* CTA menempel di zona jempol */}
      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: 0.35 }}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/30 bg-white/90 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md"
      >
        <div className="mx-auto max-w-lg">
          {isInactive ? (
            <p className="flex min-h-14 items-center justify-center gap-2 rounded-2xl type-body font-semibold text-on-surface-variant ring-1 ring-inset ring-outline-variant/60">
              <span className="material-symbols-outlined">event_busy</span>
              {isClosed ? 'Lowongan ini sudah ditutup' : 'Lowongan sedang ditangguhkan'}
            </p>
          ) : (
            <Link
              href={`/${token}/apply`}
              onClick={() => trackEvent('form_start')}
              className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-primary type-heading text-on-primary shadow-lg shadow-primary/30 transition-transform active:scale-[0.97]"
            >
              Mulai lamaran
              <span className="material-symbols-outlined">arrow_forward</span>
            </Link>
          )}
        </div>
      </motion.div>
    </main>
  );
}
