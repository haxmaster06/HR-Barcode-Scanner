'use client';

import { useState, useEffect } from 'react';

interface Session {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

export default function SecurityAccessTab() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: ''
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

  const fetchSessions = async () => {
    try {
      setIsLoadingSessions(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`${API_URL}/api/sessions`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const result = await response.json();
      if (result.status === 'success') {
        setSessions(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.new_password !== passwordForm.new_password_confirmation) {
      setPasswordMessage({ type: 'error', text: 'Konfirmasi password baru tidak cocok.' });
      return;
    }

    setIsChangingPassword(true);
    setPasswordMessage(null);

    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`${API_URL}/api/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify(passwordForm)
      });
      const result = await response.json();
      
      if (response.ok && result.status === 'success') {
        setPasswordMessage({ type: 'success', text: result.message });
        setPasswordForm({ current_password: '', new_password: '', new_password_confirmation: '' });
      } else {
        setPasswordMessage({ type: 'error', text: result.message || 'Gagal mengubah password.' });
      }
    } catch (error) {
      setPasswordMessage({ type: 'error', text: 'Terjadi kesalahan koneksi.' });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleRevokeSession = async (id: number) => {
    if (!confirm('Yakin ingin mengakhiri sesi ini? Perangkat tersebut akan langsung logout.')) return;

    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`${API_URL}/api/sessions/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      
      if (response.ok) {
        setSessions(sessions.filter(s => s.id !== id));
      }
    } catch (error) {
      alert('Gagal menghapus sesi.');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 max-w-4xl">
      {/* Change Password Card */}
      <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/20 shadow-sm">
        <h2 className="text-lg font-headline font-bold text-on-surface mb-6 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">lock_reset</span>
          Keamanan & Katasandi
        </h2>

        <form onSubmit={handlePasswordChange} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Katasandi Saat Ini</label>
              <div className="relative">
                <input 
                  type="password" 
                  required
                  value={passwordForm.current_password}
                  onChange={e => setPasswordForm({...passwordForm, current_password: e.target.value})}
                  className="w-full border border-outline-variant/40 rounded-xl px-4 py-2.5 text-sm font-medium text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Katasandi Baru</label>
              <input 
                type="password" 
                required
                value={passwordForm.new_password}
                onChange={e => setPasswordForm({...passwordForm, new_password: e.target.value})}
                className="w-full border border-outline-variant/40 rounded-xl px-4 py-2.5 text-sm font-medium text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                placeholder="Min. 6 karakter"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-outline uppercase tracking-widest mb-2">Konfirmasi Katasandi Baru</label>
              <input 
                type="password" 
                required
                value={passwordForm.new_password_confirmation}
                onChange={e => setPasswordForm({...passwordForm, new_password_confirmation: e.target.value})}
                className="w-full border border-outline-variant/40 rounded-xl px-4 py-2.5 text-sm font-medium text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                placeholder="Ulangi katasandi baru"
              />
            </div>
          </div>

          {passwordMessage && (
            <div className={`p-4 rounded-xl flex items-center gap-3 animate-in fade-in zoom-in slide-in-from-top-4 duration-300 ${passwordMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
              <span className="material-symbols-outlined text-[20px]">{passwordMessage.type === 'success' ? 'check_circle' : 'error'}</span>
              <p className="text-xs font-bold">{passwordMessage.text}</p>
            </div>
          )}

          <div className="pt-2">
            <button 
              type="submit"
              disabled={isChangingPassword}
              className="signature-texture-cta px-8 py-3 rounded-xl font-bold text-sm shadow-lg hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isChangingPassword ? 'Memproses...' : 'Ubah Katasandi'}
              {!isChangingPassword && <span className="material-symbols-outlined text-sm">key</span>}
            </button>
          </div>
        </form>
      </div>

      {/* Sesi Aktif Card */}
      <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/20 shadow-sm overflow-hidden">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">devices</span>
            Sesi & Perangkat Aktif
          </h2>
          <button 
            onClick={fetchSessions}
            className="p-2 text-outline hover:text-primary transition-colors"
            title="Refresh"
          >
            <span className={`material-symbols-outlined ${isLoadingSessions ? 'animate-spin' : ''}`}>refresh</span>
          </button>
        </div>

        <div className="space-y-4">
          {isLoadingSessions ? (
            <div className="py-12 flex flex-col items-center justify-center opacity-40">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mb-3"></div>
              <p className="text-xs font-bold uppercase tracking-widest text-outline">Memuat Data Sesi...</p>
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-12 text-center text-outline-variant italic text-sm">Tidak ada sesi aktif ditemukan.</div>
          ) : (
            <div className="divide-y divide-outline-variant/10 border border-outline-variant/20 rounded-2xl overflow-hidden">
              {sessions.map((session) => (
                <div key={session.id} className="p-5 flex items-center justify-between hover:bg-surface-container-lowest/50 transition-colors bg-white/40">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center border border-outline-variant/20 text-on-surface-variant">
                      <span className="material-symbols-outlined">
                        {session.name.toLowerCase().includes('mobile') ? 'smartphone' : 'laptop_mac'}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-on-surface">{session.name || 'Sesi Tidak Dikenal'}</p>
                        {session.last_used_at && new Date(session.last_used_at).getTime() > Date.now() - 5000 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-tighter border border-emerald-100 animate-pulse">Aktif</span>
                        )}
                      </div>
                      <p className="text-[11px] text-on-surface-variant font-medium mt-0.5 flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-outline-variant shrink-0"></span>
                        Login pada {formatDate(session.created_at)}
                      </p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => handleRevokeSession(session.id)}
                    className="p-2 text-outline hover:text-error hover:bg-error/5 rounded-xl transition-all"
                    title="Hapus Sesi"
                  >
                    <span className="material-symbols-outlined text-[20px]">logout</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 p-4 bg-primary/5 rounded-2xl border border-primary/10 flex gap-4 items-start">
          <span className="material-symbols-outlined text-primary text-[20px]">info</span>
          <p className="text-[11px] text-primary/80 leading-relaxed font-medium">
            Sesi menunjukkan perangkat yang saat ini memiliki akses ke akun Anda. Anda dapat mengakhiri sesi yang tidak Anda kenali atau perangkat yang sudah tidak digunakan.
          </p>
        </div>
      </div>
    </div>
  );
}
