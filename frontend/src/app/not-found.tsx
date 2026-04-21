import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-6 text-center text-on-surface">
      <div className="w-24 h-24 bg-surface-container-high rounded-full flex items-center justify-center mb-6">
        <span className="material-symbols-outlined text-5xl text-outline-variant">find_in_page</span>
      </div>
      <h1 className="text-3xl font-headline font-extrabold mb-3 tracking-tight">Halaman Tidak Ditemukan</h1>
      <p className="text-on-surface-variant max-w-md mx-auto leading-relaxed mb-10">
        Lowongan pekerjaan mungkin telah ditutup, ditarik, atau Anda mengakses tautan yang tidak valid. Apabila Anda merasa ini adalah sebuah kesalahan, silakan hubungi tim HR kami.
      </p>
      <div className="flex flex-col gap-4">
        <a 
          href="https://hbmcorp.co.id" 
          className="signature-texture-cta text-on-primary px-8 py-3 rounded-xl font-bold text-sm shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
        >
          Pelajari Lebih Lanjut tentang HBM Corp
        </a>
      </div>
    </div>
  );
}
