'use client';

import Image from 'next/image';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';

export default function LandingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const fetchCampaign = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns/${token}`);
        if (response.ok) {
          const result = await response.json();
          setCampaign(result.data);
        } else if (response.status === 410) {
          setIsExpired(true);
        }
      } catch (err) {
        console.error('Failed to fetch campaign:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaign();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="w-full max-w-md mx-auto px-6">
          <div className="bg-surface-container-lowest rounded-3xl p-8 animate-pulse space-y-6">
            <div className="h-10 w-32 bg-surface-container-high rounded-xl mx-auto"></div>
            <div className="h-8 w-3/4 bg-surface-container-high rounded-lg mx-auto"></div>
            <div className="h-5 w-full bg-surface-container rounded mx-auto"></div>
            <div className="h-14 w-full bg-surface-container rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-6 text-center">
        <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mb-6 animate-bounce">
          <span className="material-symbols-outlined text-5xl text-rose-600">timer_off</span>
        </div>
        <h1 className="text-3xl font-headline font-extrabold text-on-surface mb-3 tracking-tight">Tautan Telah Kedaluwarsa</h1>
        <p className="text-on-surface-variant max-w-sm mx-auto leading-relaxed">
          Masa berlaku untuk QR Code ini telah habis. Silakan hubungi tim HR kami jika Anda masih berminat untuk melamar pada posisi ini.
        </p>
        <div className="mt-10 flex flex-col gap-4">
          <a href="https://hbmcorp.co.id" className="signature-texture-cta text-on-primary px-8 py-3 rounded-xl font-bold text-sm shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all">
            Kunjungi Website Perusahaan
          </a>
        </div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-6 text-center">
        <span className="material-symbols-outlined text-6xl text-outline-variant mb-4">link_off</span>
        <h1 className="text-3xl font-headline font-bold text-on-surface mb-2 tracking-tight">Tautan Tidak Ditemukan</h1>
        <p className="text-on-surface-variant max-w-md mx-auto leading-relaxed">
          Data kampanye tidak ditemukan atau mungkin telah dihapus. Pastikan Anda memindai QR Code yang benar.
        </p>
        <a href="https://hbmcorp.co.id" className="mt-8 text-primary font-bold hover:underline flex items-center gap-2 justify-center">
          <span className="material-symbols-outlined text-sm">home</span>
          Pelajari Lebih Lanjut
        </a>
      </div>
    );
  }

  // Determine priority badge
  const priorityMap: Record<string, { label: string; color: string }> = {
    high: { label: 'Urgent', color: 'bg-red-50 text-red-600 border-red-200' },
    medium: { label: 'Prioritas', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    low: { label: 'Normal', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  };
  const priority = priorityMap[campaign.priority] || priorityMap.medium;

  // Campaign status check
  const isClosed = campaign.status === 'closed';
  const isPaused = campaign.status === 'paused';
  const isInactive = isClosed || isPaused;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 bg-surface text-on-surface">
      {/* Background Decorators */}
      <div className="absolute top-[-10%] right-[-8%] w-[350px] h-[350px] bg-primary-container/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-8%] w-[300px] h-[300px] bg-tertiary-container/15 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Main Card */}
      <section className="w-full max-w-lg z-10 py-12">
        <div className="bg-surface-container-lowest rounded-3xl ambient-shadow border border-outline-variant/10 overflow-hidden">
          
          {/* Header with Logo */}
          <div className="px-8 pt-8 pb-4 text-center">
            <div className="mb-6 flex justify-center">
              <Image src="/logo-hbm.png" alt="HBM Corporation" width={140} height={44} className="object-contain" priority />
            </div>

            {/* Position Title */}
            <h1 className="font-headline text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight leading-tight mb-3">
              {campaign.title}
            </h1>

            {/* Department & Location */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-on-surface-variant mb-4">
              {campaign.department && (
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary/60">apartment</span>
                  {campaign.department}
                </span>
              )}
              {campaign.location && (
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary/60">location_on</span>
                  {campaign.location}
                </span>
              )}
            </div>

            {/* Priority Badge */}
            <div className="flex justify-center mb-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${priority.color}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                {priority.label}
              </span>
            </div>
          </div>

          {/* Divider */}
          <div className="mx-8 border-t border-outline-variant/10"></div>

          {/* Description */}
          {campaign.description && (
            <div className="px-8 py-5">
              <p className="text-sm text-on-surface-variant/80 leading-relaxed text-center">
                {campaign.description}
              </p>
            </div>
          )}

          {/* Job Details */}
          <div className="px-8 pb-5 space-y-0">
            {campaign.seniority && (
              <div className="flex items-center gap-3 py-3 border-b border-outline-variant/8 last:border-b-0">
                <div className="w-9 h-9 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-primary/70 text-[18px]">trending_up</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-outline-variant/70">Level Posisi</p>
                  <p className="text-sm font-bold text-on-surface">{campaign.seniority}</p>
                </div>
              </div>
            )}
            {campaign.min_education && (
              <div className="flex items-center gap-3 py-3 border-b border-outline-variant/8 last:border-b-0">
                <div className="w-9 h-9 rounded-lg bg-indigo-500/8 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-indigo-600/70 text-[18px]">school</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-outline-variant/70">Pendidikan Minimal</p>
                  <p className="text-sm font-bold text-on-surface">{campaign.min_education.name}</p>
                </div>
              </div>
            )}
            {campaign.target_salary && (
              <div className="flex items-center gap-3 py-3 border-b border-outline-variant/8 last:border-b-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/8 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-emerald-600/70 text-[18px]">payments</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-outline-variant/70">Kisaran Gaji</p>
                  <p className="text-sm font-bold text-on-surface">{campaign.target_salary}</p>
                </div>
              </div>
            )}
            {campaign.closed_at && (
              <div className="flex items-center gap-3 py-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500/8 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-amber-600/70 text-[18px]">event</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-outline-variant/70">Batas Akhir</p>
                  <p className="text-sm font-bold text-on-surface">
                    {new Date(campaign.closed_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* CTA */}
          <div className="px-8 pb-8 pt-2">
            {isInactive ? (
              <div className="text-center py-4 px-6 bg-surface-container rounded-xl border border-outline-variant/10">
                <span className="material-symbols-outlined text-3xl text-outline-variant mb-2 block">event_busy</span>
                <p className="text-sm font-semibold text-on-surface-variant">
                  {isClosed ? 'Lowongan ini sudah ditutup.' : 'Lowongan ini sedang ditangguhkan.'}
                </p>
                <p className="text-xs text-outline-variant mt-1">Silakan hubungi HR untuk informasi lebih lanjut.</p>
              </div>
            ) : (
              <Link
                href={`/${token}/apply`}
                className="w-full signature-texture-cta text-on-primary py-4 rounded-xl font-headline font-bold text-base hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 shadow-lg flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-xl">edit_note</span>
                Mulai Lamaran
              </Link>
            )}
          </div>
        </div>

        {/* Footer Note */}
        <p className="text-center text-xs text-outline-variant/60 mt-6">
          &copy; {new Date().getFullYear()} HBM Corporation &middot; Sistem Rekrutmen Digital
        </p>
      </section>
    </main>
  );
}
