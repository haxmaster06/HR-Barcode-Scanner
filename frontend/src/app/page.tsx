'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import StatusScreen from '@/components/application/StatusScreen';

export default function Home() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isApplicantDomain, setIsApplicantDomain] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (window.location.hostname === 'hbm-careers.site') {
      setIsApplicantDomain(true);
    } else {
      // Domain admin (atau lainnya) → halaman login
      router.replace('/login');
    }
  }, [router]);

  if (!mounted || !isApplicantDomain) return null;

  return (
    <StatusScreen icon="qr_code_scanner" title="Portal lamaran HBM">
      <p>Pendaftaran hanya bisa dilakukan lewat tautan khusus tiap lowongan.</p>
      <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-left shadow-float">
        <span className="block type-heading text-on-surface">Cara melamar</span>
        Pindai <strong className="font-semibold text-on-surface">QR code</strong> pada poster lowongan, atau buka tautan pendaftaran yang dibagikan tim HR.
      </p>
    </StatusScreen>
  );
}
