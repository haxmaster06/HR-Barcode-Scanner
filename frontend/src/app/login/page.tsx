'use client';

import { useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import Button from '@/components/ui/Button';
import { useRouter } from 'next/navigation';

const FEATURES = [
  { icon: 'qr_code_scanner', text: 'Pelamar masuk realtime dari scan QR' },
  { icon: 'filter_list', text: 'Saring cepat: skor, pendidikan, jenis kelamin' },
  { icon: 'chat', text: 'Kabari kandidat lewat WhatsApp sekali klik' },
];

/** Motif pola sudut QR (finder pattern) — merujuk produk, bukan hiasan acak. */
function QrMotif({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden>
      {[
        [0, 0],
        [80, 0],
        [0, 80],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 2} y={y + 2} width="36" height="36" rx="9" stroke="currentColor" strokeWidth="4" />
          <rect x={x + 13} y={y + 13} width="14" height="14" rx="4" fill="currentColor" />
        </g>
      ))}
      {[
        [52, 8], [60, 24], [52, 52], [68, 60], [88, 52], [100, 68], [56, 88], [72, 100], [92, 92], [104, 104],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="10" height="10" rx="2.5" fill="currentColor" />
      ))}
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const checkCaps = (e: KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState('CapsLock'));
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
      const res = await fetch(`${apiUrl}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (res.ok && data.status === 'success') {
        // Save token to localStorage
        localStorage.setItem('admin_token', data.data.token);
        localStorage.setItem('admin_user', JSON.stringify(data.data.user));
        
        // Redirect to dashboard
        router.push('/dashboard');
      } else {
        setError(data.message || data.errors?.email?.[0] || 'Login gagal.');
      }
    } catch (err) {
      setError('Koneksi gagal. Periksa jaringan Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-surface px-4 py-8 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
        className="grid grid-cols-1 w-full max-w-sm overflow-hidden rounded-[1.75rem] bg-white shadow-float-hover lg:max-w-5xl lg:grid-cols-[1.05fr_1fr]"
      >
        {/* Panel brand (desktop) */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-on-primary lg:flex">
          <QrMotif className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 text-white/[0.07]" />
          <QrMotif className="pointer-events-none absolute -bottom-16 -left-12 h-56 w-56 text-white/[0.05]" />

          <p className="relative type-overline text-white/80">HBM Corporation · Talent screening</p>

          <div className="relative">
            <h2 className="type-display text-white">Dari scan QR sampai keputusan, dalam satu dashboard.</h2>
            <ul className="mt-8 space-y-4">
              {FEATURES.map((f, i) => (
                <motion.li
                  key={f.text}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.1, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center gap-3 type-body text-white/90"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 ring-1 ring-inset ring-white/20">
                    <span className="material-symbols-outlined text-[20px]">{f.icon}</span>
                  </span>
                  {f.text}
                </motion.li>
              ))}
            </ul>
          </div>

          <p className="relative type-meta text-white/70">© {new Date().getFullYear()} HBM Corporation · Human Resources</p>
        </aside>

        {/* Form */}
        <section className="p-6 sm:p-10 lg:p-12">
          <Image src="/logo-hbm-corp.png" alt="HBM Corporation" width={878} height={190} priority className="h-auto w-40 sm:w-44" />

          <h1 className="mt-8 type-display text-on-surface">Masuk ke dashboard</h1>
          <p className="mt-1 type-body text-on-surface-variant">Khusus tim HR — gunakan akun yang diberikan admin sistem.</p>

          <form onSubmit={handleLogin} className="mt-8 space-y-4">
            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, x: 0 }}
                  animate={{ opacity: 1, x: [0, -10, 10, -6, 6, 0] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4 }}
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-error/30 px-4 py-3 type-body font-semibold text-error"
                >
                  <span className="material-symbols-outlined text-[20px]">error</span>
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <div>
              <label htmlFor="login-email" className="field-label">Email</label>
              <div className="field">
                <span className="material-symbols-outlined field-icon">mail</span>
                <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus autoComplete="username" inputMode="email" autoCapitalize="none" placeholder="nama@hbm.co.id" className="field-input" />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="field-label">Kata sandi</label>
              <div className="field">
                <span className="material-symbols-outlined field-icon">lock</span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={checkCaps}
                  onKeyDown={checkCaps}
                  required
                  autoComplete="current-password"
                  className="field-input"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-on-surface-variant hover:text-primary" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                  <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
              <AnimatePresence>
                {capsLock && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="ml-1 mt-1.5 flex items-center gap-1 type-meta font-semibold text-amber-800">
                    <span className="material-symbols-outlined text-[16px]">keyboard_capslock</span>
                    Caps Lock aktif
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <Button type="submit" loading={loading} icon="login" className="w-full !min-h-12">Masuk</Button>
          </form>

          <p className="mt-8 border-t border-outline-variant/30 pt-5 type-meta text-on-surface-variant">
            Lupa kata sandi atau belum punya akun? Hubungi admin sistem HR.
          </p>
        </section>
      </motion.div>
    </main>
  );
}
