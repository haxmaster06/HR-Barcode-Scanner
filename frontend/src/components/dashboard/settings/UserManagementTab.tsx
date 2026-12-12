'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { toast } from 'sonner';
import Button from '@/components/ui/Button';
import Sheet from '@/components/ui/Sheet';
import Skeleton from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import { useConfirm } from '@/components/ui/ConfirmProvider';

interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
const initials = (name: string) => name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

export default function UserManagementTab() {
  const confirm = useConfirm();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [errorText, setErrorText] = useState('');

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API}/api/users`);
      if (res.ok) setUsers((await res.json()).data);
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
    setEditingUser(user ?? null);
    setFormData({ name: user?.name ?? '', email: user?.email ?? '', password: '' });
    setErrorText('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorText('');
    try {
      const sendData: Record<string, string> = { name: formData.name, email: formData.email };
      if (formData.password) sendData.password = formData.password;
      const res = await fetch(editingUser ? `${API}/api/users/${editingUser.id}` : `${API}/api/users`, {
        method: editingUser ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sendData),
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        toast.success(editingUser ? 'Data admin diperbarui.' : 'Admin baru ditambahkan.');
        fetchUsers();
        setIsModalOpen(false);
      } else {
        setErrorText(data.message || 'Terjadi kesalahan validasi.');
      }
    } catch {
      setErrorText('Koneksi terputus.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (user: User) => {
    if (!(await confirm({ title: `Hapus admin ${user.name}?`, message: 'Akun ini tidak bisa lagi masuk ke dashboard.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    try {
      const res = await fetch(`${API}/api/users/${user.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        toast.success('Admin dihapus.');
        fetchUsers();
      } else {
        toast.error(data.message || 'Gagal menghapus admin.');
      }
    } catch {
      toast.error('Koneksi gagal.');
    }
  };

  const input = (key: 'name' | 'email' | 'password', label: string, type: string, icon: string, autoComplete: string, required = true) => (
    <div>
      <label htmlFor={`um-${key}`} className="field-label">{label}</label>
      <div className="field">
        <span className="material-symbols-outlined field-icon">{icon}</span>
        <input
          id={`um-${key}`}
          type={type}
          required={required}
          autoComplete={autoComplete}
          value={formData[key]}
          onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
          className="field-input"
        />
      </div>
    </div>
  );

  return (
    <section className="rounded-2xl bg-white shadow-float">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/30 p-5">
        <div>
          <h2 className="type-title text-on-surface">Admin dashboard</h2>
          <p className="type-meta text-on-surface-variant">Orang yang bisa masuk dan mengelola rekrutmen.</p>
        </div>
        <Button icon="person_add" onClick={() => openModal()}>Tambah admin</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : users.length === 0 ? (
        <EmptyState icon="manage_accounts" title="Belum ada admin lain" description="Tambahkan rekan HR supaya bisa ikut menyaring pelamar." />
      ) : (
        <ul className="divide-y divide-outline-variant/20">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-5 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-headline font-extrabold text-primary type-meta">{initials(u.name)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate type-heading text-on-surface">{u.name}</p>
                <p className="truncate type-meta text-on-surface-variant">{u.email}</p>
              </div>
              <button onClick={() => openModal(u)} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary" aria-label={`Edit ${u.name}`}>
                <span className="material-symbols-outlined text-[20px]">edit</span>
              </button>
              <button onClick={() => handleDelete(u)} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-error/8 hover:text-error" aria-label={`Hapus ${u.name}`}>
                <span className="material-symbols-outlined text-[20px]">delete</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? 'Edit admin' : 'Tambah admin'}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setIsModalOpen(false)} disabled={isSaving}>Batal</Button>
            <Button type="submit" form="user-form" icon="save" loading={isSaving} className="flex-1">Simpan</Button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSave} className="space-y-4">
          {errorText && <p role="alert" className="rounded-xl border border-error/30 px-4 py-3 type-body font-semibold text-error">{errorText}</p>}
          {input('name', 'Nama lengkap', 'text', 'person', 'name')}
          {input('email', 'Email', 'email', 'mail', 'email')}
          {input('password', editingUser ? 'Kata sandi baru (kosongkan bila tidak diubah)' : 'Kata sandi', 'password', 'lock', 'new-password', !editingUser)}
        </form>
      </Sheet>
    </section>
  );
}
