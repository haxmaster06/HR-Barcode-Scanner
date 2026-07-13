'use client';

import { useState, useEffect } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export default function UserManagementTab() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errorText, setErrorText] = useState('');

  const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API}/api/users`);
      if (res.ok) {
        const body = await res.json();
        setUsers(body.data);
      }
    } catch (error) {
      console.error('Fetch users error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({ name: user.name, email: user.email, password: '' });
    } else {
      setEditingUser(null);
      setFormData({ name: '', email: '', password: '' });
    }
    setErrorText('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorText('');

    try {
      const url = editingUser ? `${API}/api/users/${editingUser.id}` : `${API}/api/users`;
      const method = editingUser ? 'PUT' : 'POST';

      const sendData: any = { name: formData.name, email: formData.email };
      if (formData.password) {
        sendData.password = formData.password;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sendData)
      });
      const data = await res.json();

      if (res.ok && data.status === 'success') {
        fetchUsers();
        closeModal();
      } else {
        setErrorText(data.message || 'Terjadi kesalahan validasi.');
      }
    } catch (err) {
      setErrorText('Koneksi terputus.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus admin ini?')) return;

    try {
      const res = await fetch(`${API}/api/users/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        fetchUsers();
      } else {
        alert(data.message || 'Gagal menghapus user');
      }
    } catch (err) {
      alert('Error koneksi.');
    }
  };

  return (
    <div className="bg-surface-container-lowest p-8 rounded-2xl ambient-shadow border border-outline-variant/20">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">manage_accounts</span>
          Manajemen Pengguna (Admin)
        </h2>
        <button 
          onClick={() => openModal()}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1 hover:bg-primary/90 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">add</span> Tambah Admin
        </button>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center p-8">
          <span className="material-symbols-outlined animate-spin text-primary text-3xl">refresh</span>
        </div>
      ) : (
        <div className="border border-outline-variant/20 rounded-xl overflow-x-auto">
          <table className="w-full min-w-[480px] text-left border-collapse">
            <thead>
              <tr className="bg-surface-container border-b border-outline-variant/20">
                <th className="px-4 py-3 text-[11px] font-black uppercase text-on-surface-variant tracking-wider">Nama</th>
                <th className="px-4 py-3 text-[11px] font-black uppercase text-on-surface-variant tracking-wider">Email</th>
                <th className="px-4 py-3 text-[11px] font-black uppercase text-on-surface-variant tracking-wider text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-sm text-on-surface">{u.name}</td>
                  <td className="px-4 py-3 text-sm text-on-surface-variant">{u.email}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openModal(u)} className="p-1.5 text-outline-variant hover:text-primary transition-colors" title="Edit">
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button onClick={() => handleDelete(u.id)} className="p-1.5 text-outline-variant hover:text-error transition-colors" title="Hapus">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-on-surface-variant">
                    Belum ada data admin lain.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal User Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-2xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200 border border-outline-variant/20">
            <div className="p-5 border-b border-outline-variant/20 flex justify-between items-center bg-surface-container/50">
              <h3 className="font-headline font-bold text-on-surface text-lg">
                {editingUser ? 'Edit Admin' : 'Tambah Admin Baru'}
              </h3>
              <button onClick={closeModal} className="text-outline-variant hover:text-error transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              {errorText && (
                <div className="bg-error/10 text-error p-3 rounded-lg text-sm font-semibold border border-error/20">
                  {errorText}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-black uppercase text-on-surface-variant mb-1">Nama Lengkap</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full border border-outline-variant/40 rounded-xl px-4 py-2 text-sm bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-on-surface-variant mb-1">Alamat Email</label>
                <input 
                  type="email" 
                  required
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full border border-outline-variant/40 rounded-xl px-4 py-2 text-sm bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-on-surface-variant mb-1">
                  Katasandi {editingUser && '(Kosongkan jika tidak ingin diubah)'}
                </label>
                <input 
                  type="password" 
                  required={!editingUser}
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  className="w-full border border-outline-variant/40 rounded-xl px-4 py-2 text-sm bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>
            </form>

            <div className="p-5 border-t border-outline-variant/20 bg-surface-container/30 flex justify-end gap-3">
              <button 
                type="button" 
                onClick={closeModal}
                className="px-5 py-2 text-sm font-semibold text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors"
                disabled={isSaving}
              >
                Batal
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="px-5 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary/90 flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {isSaving ? <span className="material-symbols-outlined animate-spin text-[18px]">refresh</span> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
