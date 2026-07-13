'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function Home() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isApplicantDomain, setIsApplicantDomain] = useState(false);

  useEffect(() => {
    setMounted(true);
    const hostname = window.location.hostname;
    if (hostname === 'hbm-careers.site') {
      setIsApplicantDomain(true);
    } else {
      // Admin domain or others, go to login
      router.replace('/login');
    }
  }, [router]);

  if (!mounted) return null;

  if (isApplicantDomain) {
    return (
      <main className="h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-10 rounded-3xl shadow-xl shadow-slate-200 border border-slate-100 max-w-lg w-full animate-in fade-in zoom-in duration-500">
          <div className="flex justify-center mb-8">
            <div className="bg-slate-50 p-4 rounded-2xl">
              <Image
                src="/logo-hbm-corp.png"
                alt="HBM Corporation"
                width={200}
                height={70}
                priority
                className="h-auto w-auto"
              />
            </div>
          </div>
          
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 rounded-full ring-1 ring-indigo-200">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600"></span>
            </span>
            Applicant Area
          </div>

          <h1 className="text-2xl font-bold text-slate-800 mb-4 tracking-tight">Pendaftaran Terpusat</h1>
          
          <div className="space-y-4 text-slate-600">
            <p className="text-sm leading-relaxed">
              Selamat datang di portal rekrutmen HBM Corporation. Untuk menjaga validitas data, pendaftaran hanya dapat dilakukan melalui tautan unik kampanye.
            </p>
            
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 flex items-start gap-3 text-left">
              <span className="material-symbols-outlined text-amber-600 mt-0.5">info</span>
              <div>
                <p className="text-xs font-bold text-amber-800 mb-1">Instruksi:</p>
                <p className="text-[11px] text-amber-700 leading-relaxed font-medium">
                  Silakan pindai **QR Code** yang tertera pada lowongan kerja atau klik tautan pendaftaran yang Anda terima dari tim HRD untuk memulai lamaran.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col items-center gap-3">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              © {new Date().getFullYear()} HBM Corporation • Human Resources
            </p>
          </div>
        </div>
      </main>
    );
  }

  return null;
}
