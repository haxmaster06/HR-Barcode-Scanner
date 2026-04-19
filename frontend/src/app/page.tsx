'use client';

import Image from 'next/image';
import Link from 'next/link';

export default function Home() {
  return (
    <main className="h-screen w-full bg-surface relative flex flex-col items-center justify-between overflow-hidden selection:bg-primary/20 selection:text-primary">
      {/* Background Decorators */}
      <div className="absolute top-[-10%] right-[-10%] w-[50vw] h-[50vw] max-w-[500px] max-h-[500px] bg-primary-container/30 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[50vw] h-[50vw] max-w-[500px] max-h-[500px] bg-tertiary-container/20 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Spacer to push content down slightly */}
      <div className="flex-1"></div>

      {/* Main Container */}
      <div className="z-10 w-full max-w-5xl px-4 sm:px-6 flex flex-col items-center text-center">
        <header className="mb-8 w-full animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-3xl mx-auto">
          <div className="flex justify-center mb-6">
            <div className="bg-white/60 backdrop-blur-sm p-4 rounded-3xl shadow-xl shadow-slate-200/50 border border-white/50">
              <Image
                src="/logo/Logo-HBM-CORP-1.png"
                alt="HBM Corporation"
                width={200}
                height={70}
                quality={100}
                priority
                className="object-contain h-auto w-auto max-w-[160px] sm:max-w-[200px] drop-shadow-sm"
              />
            </div>
          </div>
          
          <span className="inline-flex items-center gap-2 px-4 py-1.5 mb-5 text-[10px] sm:text-xs font-label font-black uppercase tracking-[0.25em] text-primary bg-white/80 rounded-full ring-1 ring-primary/20 shadow-sm backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Official HR Gateway
          </span>
          
          <h1 className="font-headline text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-slate-800 tracking-[-0.04em] leading-[1.1] mb-4">
            Intelligent <br className="hidden sm:block" /> <span className="text-primary italic pr-1">Recruitment.</span>
          </h1>
          
          <p className="text-sm sm:text-base md:text-lg text-slate-500 font-body leading-relaxed max-w-2xl mx-auto mb-8">
            Elevating professional excellence through advanced talent screening. Welcome to the centralized HR portal of HBM Corporation.
          </p>
        </header>

        <nav className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300 w-full max-w-sm sm:max-w-none mx-auto justify-center">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto bg-gradient-to-r from-primary to-blue-600 text-white px-8 py-3.5 sm:py-4 rounded-2xl font-headline font-extrabold text-sm sm:text-base hover:scale-[1.03] active:scale-[0.98] transition-transform duration-300 shadow-xl shadow-primary/20 flex items-center justify-center gap-2 border border-blue-500/50"
          >
            Access Dashboard <span className="material-symbols-outlined text-lg">arrow_forward</span>
          </Link>
          
          <div className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 sm:py-4 bg-white/70 backdrop-blur-xl rounded-2xl border border-slate-200 text-slate-500 font-label text-sm font-bold shadow-sm cursor-default hover:bg-white transition-colors">
            <span className="material-symbols-outlined text-slate-400 text-lg">qr_code_scanner</span>
            Scan Code to Apply
          </div>
        </nav>
      </div>

      <div className="flex-1"></div>

      <footer className="w-full max-w-5xl px-6 pb-6 mt-auto flex flex-col sm:flex-row items-center justify-between gap-4 opacity-60 hover:opacity-100 transition-opacity z-10">
        <p className="text-[10px] font-label font-bold uppercase tracking-widest text-slate-400 text-center sm:text-left">
          © {new Date().getFullYear()} HBM Corporation • Human Resources Division
        </p>
        <div className="flex gap-4 text-slate-400">
            <span className="material-symbols-outlined text-sm cursor-help hover:text-primary transition-colors" title="Secure Environment">security</span>
            <span className="material-symbols-outlined text-sm cursor-help hover:text-primary transition-colors" title="Global Sync">public</span>
            <span className="material-symbols-outlined text-sm cursor-help hover:text-primary transition-colors" title="Data Analytics">analytics</span>
        </div>
      </footer>
    </main>
  );
}
