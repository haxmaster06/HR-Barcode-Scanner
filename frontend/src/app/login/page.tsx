'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Button from '@/components/ui/Button';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
    <main className="flex min-h-[100dvh] items-center justify-center bg-surface px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 text-center">
          <motion.span
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 15, delay: 0.1 }}
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-lg shadow-primary/30"
          >
            <span className="material-symbols-outlined text-[34px]">admin_panel_settings</span>
          </motion.span>
          <h1 className="type-display text-on-surface">Masuk dashboard HR</h1>
          <p className="mt-1 type-body text-on-surface-variant">Sistem rekrutmen HBM Corporation</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 rounded-2xl bg-white p-6 shadow-float">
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
              <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" inputMode="email" placeholder="admin@hbm.co.id" className="field-input" />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="field-label">Kata sandi</label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">lock</span>
              <input id="login-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="field-input" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-on-surface-variant hover:text-primary" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>

          <Button type="submit" loading={loading} icon="login" className="w-full">Masuk</Button>
        </form>
      </motion.div>
    </main>
  );
}
