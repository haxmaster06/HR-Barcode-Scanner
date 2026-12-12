'use client';

import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import clsx from 'clsx';
import QuestionBuilder from '@/components/dashboard/QuestionBuilder';
import Button from '@/components/ui/Button';
import BulkBar from '@/components/ui/BulkBar';
import Sheet from '@/components/ui/Sheet';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useConfirm } from '@/components/ui/ConfirmProvider';
import { springSoft } from '@/lib/motion';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

interface Template {
  id: number;
  name: string;
  description: string | null;
  is_default: boolean;
  items_count?: number;
  created_at: string;
}

export default function TemplatesPage() {
  const confirm = useConfirm();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/questionnaire-templates`);
      const json = await res.json();
      if (json.status === 'success') setTemplates(json.data);
    } catch (e) {
      console.error(e);
      toast.error('Gagal memuat template.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const openTemplate = async (id: number) => {
    setOpeningId(id);
    try {
      const res = await fetch(`${API}/api/questionnaire-templates/${id}`);
      const json = await res.json();
      if (json.status === 'success') setSelectedTemplate(json.data);
    } catch (e) {
      console.error(e);
      toast.error('Gagal membuka template.');
    } finally {
      setOpeningId(null);
    }
  };

  const openForm = (tpl?: Template) => {
    setEditingId(tpl?.id ?? null);
    setFormName(tpl?.name ?? '');
    setFormDesc(tpl?.description ?? '');
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(editingId ? `${API}/api/questionnaire-templates/${editingId}` : `${API}/api/questionnaire-templates`, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: formName, description: formDesc }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(json.message || 'Template tersimpan.');
        setFormOpen(false);
        fetchTemplates();
      } else {
        toast.error(json.message || 'Gagal menyimpan template.');
      }
    } catch {
      toast.error('Gagal menyimpan template.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl: Template) => {
    if (!(await confirm({ title: `Hapus "${tpl.name}"?`, message: 'Template beserta seluruh pertanyaannya akan dihapus.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    try {
      const res = await fetch(`${API}/api/questionnaire-templates/${tpl.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Template dihapus.');
        fetchTemplates();
      } else {
        toast.error('Gagal menghapus template.');
      }
    } catch {
      toast.error('Gagal menghapus template.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!(await confirm({ title: `Hapus ${selectedIds.size} template?`, message: 'Template terpilih beserta pertanyaannya akan dihapus.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    setBulkDeleting(true);
    try {
      const res = await fetch(`${API}/api/questionnaire-templates/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(json.message || 'Template terpilih dihapus.');
        setSelectedIds(new Set());
        fetchTemplates();
      } else {
        toast.error(json.message || 'Gagal menghapus template.');
      }
    } catch {
      toast.error('Koneksi gagal.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = templates.filter((t) => !q || t.name.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q));
  const allChecked = filtered.length > 0 && selectedIds.size === filtered.length;
  const toggleOne = (id: number) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Mode editor: Question Builder layar penuh
  if (selectedTemplate) {
    return (
      <motion.div className="space-y-5" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={springSoft}>
        <header className="flex items-start gap-3">
          <button
            onClick={() => setSelectedTemplate(null)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-on-surface-variant shadow-float transition-colors hover:text-primary"
            aria-label="Kembali ke daftar template"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="min-w-0">
            <p className="type-overline text-primary">Template kuesioner</p>
            <h1 className="type-display text-on-surface">{selectedTemplate.name}</h1>
            {selectedTemplate.description && <p className="mt-0.5 type-body text-on-surface-variant">{selectedTemplate.description}</p>}
          </div>
        </header>
        <section className="rounded-2xl bg-white p-4 shadow-float sm:p-6">
          <QuestionBuilder resourceId={selectedTemplate.id} resourceType="template" />
        </section>
      </motion.div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4 hbm-reveal">
        <div>
          <h1 className="type-display text-on-surface">Template Kuesioner</h1>
          <p className="mt-1 type-body text-on-surface-variant">Kumpulan pertanyaan siap pakai untuk kampanye berikutnya.</p>
        </div>
        <Button icon="add" onClick={() => openForm()} className="max-sm:w-full">Buat template</Button>
      </header>

      <div className="field max-w-md shadow-float">
        <span className="material-symbols-outlined field-icon">search</span>
        <input type="search" placeholder="Cari template…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="field-input min-h-11" aria-label="Cari template" />
      </div>

      <section className="rounded-2xl bg-white shadow-float">
        <div className="flex items-center gap-3 border-b border-outline-variant/30 px-2 py-2 md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_8rem_7rem_6.5rem]">
          <label className="flex h-11 w-11 cursor-pointer items-center justify-center">
            <input type="checkbox" checked={allChecked} onChange={() => setSelectedIds(allChecked ? new Set() : new Set(filtered.map((t) => t.id)))} className="h-4 w-4 rounded accent-primary" aria-label="Pilih semua" />
          </label>
          <span className="type-overline text-on-surface-variant">Template</span>
          <span className="hidden type-overline text-on-surface-variant md:block">Dibuat</span>
          <span className="ml-auto type-overline text-on-surface-variant md:ml-0 md:text-center">Pertanyaan</span>
          <span className="hidden md:block" />
        </div>

        {loading ? (
          <div className="space-y-3 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="description"
            title={templates.length ? 'Tidak ada yang cocok' : 'Belum ada template'}
            description={templates.length ? 'Coba kata kunci lain.' : 'Buat template agar pertanyaan bisa dipakai ulang di banyak kampanye.'}
            action={!templates.length && <Button icon="add" onClick={() => openForm()}>Buat template</Button>}
          />
        ) : (
          <ul className="divide-y divide-outline-variant/20">
            <AnimatePresence initial={false} mode="popLayout">
              {filtered.map((tpl, i) => {
                const checked = selectedIds.has(tpl.id);
                return (
                  <motion.li
                    key={tpl.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { ...springSoft, delay: Math.min(i, 10) * 0.03 } }}
                    exit={{ opacity: 0 }}
                    onClick={() => openTemplate(tpl.id)}
                    className={clsx('group flex cursor-pointer items-center gap-3 px-2 py-2.5 transition-colors md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_8rem_7rem_6.5rem]', checked ? 'bg-error/[0.04]' : 'hover:bg-primary/[0.03]')}
                  >
                    <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={checked} onChange={() => toggleOne(tpl.id)} className="h-4 w-4 rounded accent-primary" aria-label={`Pilih ${tpl.name}`} />
                    </label>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate type-heading font-bold text-on-surface group-hover:text-primary ">
                        {tpl.name}
                        {openingId === tpl.id && <span className="material-symbols-outlined animate-spin text-[16px] text-primary">progress_activity</span>}
                      </p>
                      {tpl.description && <p className="truncate type-meta text-on-surface-variant ">{tpl.description}</p>}
                    </div>
                    <p className="hidden type-body text-on-surface-variant md:block">{new Date(tpl.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    <p className="w-10 text-center type-stat text-on-surface md:w-auto">{tpl.items_count || 0}</p>
                    <div className="flex shrink-0 justify-end" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => openForm(tpl)} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary" aria-label={`Ubah nama ${tpl.name}`}>
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </button>
                      <button onClick={() => handleDelete(tpl)} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-error/8 hover:text-error" aria-label={`Hapus ${tpl.name}`}>
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>

      <BulkBar count={selectedIds.size} onClear={() => setSelectedIds(new Set())} onDelete={handleBulkDelete} loading={bulkDeleting} />

      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Ubah template' : 'Template baru'}
        description={editingId ? undefined : 'Setelah dibuat, buka template untuk menyusun pertanyaannya.'}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button type="submit" form="template-form" icon="save" loading={saving} className="flex-1">{editingId ? 'Perbarui' : 'Simpan'}</Button>
          </>
        }
      >
        <form id="template-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="tpl-name" className="field-label">Nama template</label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">description</span>
              <input id="tpl-name" required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="mis. Template QC Inspector" className="field-input" />
            </div>
          </div>
          <div>
            <label htmlFor="tpl-desc" className="field-label">Deskripsi <span className="font-normal text-outline">(opsional)</span></label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">notes</span>
              <input id="tpl-desc" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Keterangan singkat" className="field-input" />
            </div>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
