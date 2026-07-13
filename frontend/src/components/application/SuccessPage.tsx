'use client';

import Image from 'next/image';
import Link from 'next/link';

export default function SuccessPage() {
  return (
    <div className="w-full max-w-2xl mx-auto animate-in fade-in zoom-in-95 duration-700">
      <div className="bg-surface-container-lowest rounded-[2rem] ambient-shadow p-8 md:p-12 text-center transition-all border border-outline-variant/20">
        <div className="flex justify-center mb-8">
          <Image src="/logo-hbm.png" alt="HBM Logo" width={140} height={40} className="object-contain" priority />
        </div>
        
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary-container text-on-primary-container rounded-full text-[10px] font-extrabold tracking-widest uppercase mb-6">
          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
          Pengiriman Berhasil
        </div>
        
        <h1 className="font-headline text-4xl md:text-5xl font-extrabold tracking-tight text-on-background leading-tight mb-6">
          Lamaran Terkirim
        </h1>
        
        <p className="text-lg text-on-surface-variant leading-relaxed max-w-lg mx-auto mb-10">
          Terima kasih atas ketertarikan Anda. Profil Anda telah berhasil dikirimkan ke tim rekrutmen HBM Corporation untuk direview.
        </p>
        
        <div className="flex justify-center">
          <a 
            href="https://hbmcorp.co.id"
            className="signature-texture-cta px-10 py-4 rounded-xl font-bold shadow-lg hover:shadow-primary/20 transition-all active:scale-95 text-on-primary"
          >
            Menuju Website HBM
          </a>
        </div>
      </div>

      {/* <div className="mt-8 w-full grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: 'analytics', title: 'Pantau Status', desc: 'Pantau perkembangan lamaran secara real-time.' },
          { icon: 'groups', title: 'Review Ahli', desc: 'Recruiter biasanya meninjau dalam 3-5 hari kerja.' },
          { icon: 'assignment_turned_in', title: 'Langkah Berikutnya', desc: 'Undangan culture-fit call jika terpilih.' },
        ].map((item) => (
          <div key={item.title} className="bg-surface-container-low p-5 rounded-2xl transition-all hover:bg-surface-container-high/50 group border border-outline-variant/10 text-center">
            <div className="w-10 h-10 mx-auto rounded-xl bg-surface-container-lowest flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-primary">{item.icon}</span>
            </div>
            <h3 className="font-headline font-bold text-sm mb-1 text-on-surface">{item.title}</h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div> */}
    </div>
  );
}
