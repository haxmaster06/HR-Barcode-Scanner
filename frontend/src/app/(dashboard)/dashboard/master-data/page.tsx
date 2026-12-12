'use client';

import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { Switch } from '@headlessui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import clsx from 'clsx';
import SmartAutocomplete from '@/components/dashboard/shared/SmartAutocomplete';
import Button from '@/components/ui/Button';
import Sheet from '@/components/ui/Sheet';
import Select from '@/components/ui/Select';
import SegmentedControl from '@/components/ui/SegmentedControl';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useConfirm } from '@/components/ui/ConfirmProvider';
import { springSnappy, springSoft } from '@/lib/motion';

// ===================== TYPES & CONFIG =====================
interface MasterItem {
  id: number;
  name: string;
  is_active: boolean;
  level?: number;
  description?: string | null;
  department?: string | null;
  category?: string | null;
}

type TabKey = 'education' | 'jobTitle' | 'position' | 'skill' | 'department';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
const PER_PAGE = 10;
const SKILL_CATEGORIES = ['Technical', 'Soft Skill', 'Business', 'Language', 'Design', 'Tools', 'Methodology'];

/** Satu sumber konfigurasi per tab — dulu tersebar di 5 switch render terpisah. */
const TABS: Record<TabKey, { label: string; icon: string; endpoint: string; noun: string; detailLabel?: string; detail?: (i: MasterItem) => string | null | undefined; placeholder: string }> = {
  education: { label: 'Pendidikan', icon: 'school', endpoint: 'education-levels', noun: 'jenjang', detailLabel: 'Level', detail: (i) => (i.level != null ? `Level ${i.level}` : null), placeholder: 'mis. D3, S1, S2' },
  jobTitle: { label: 'Jabatan', icon: 'badge', endpoint: 'job-titles', noun: 'jabatan', detailLabel: 'Deskripsi', detail: (i) => i.description, placeholder: 'mis. Supervisor' },
  position: { label: 'Posisi', icon: 'work', endpoint: 'positions', noun: 'posisi', detailLabel: 'Departemen', detail: (i) => i.department, placeholder: 'mis. Operator Produksi' },
  skill: { label: 'Keterampilan', icon: 'psychology', endpoint: 'skills', noun: 'keterampilan', detailLabel: 'Kategori', detail: (i) => i.category, placeholder: 'mis. Excel, Leadership' },
  department: { label: 'Departemen', icon: 'corporate_fare', endpoint: 'departments', noun: 'departemen', placeholder: 'mis. Finance, HRD' },
};
const TAB_KEYS = Object.keys(TABS) as TabKey[];

// ===================== COMPONENT =====================
export default function MasterDataPage() {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<TabKey>('education');
  const tab = TABS[activeTab];

  const [data, setData] = useState<MasterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ currentPage: 1, lastPage: 1, total: 0 });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [typeFilter, setTypeFilter] = useState(''); // kategori (skill) / departemen (posisi)
  const [levelFilter, setLevelFilter] = useState(''); // level (pendidikan)
  const [typeOptions, setTypeOptions] = useState<string[]>([]);
  const [levelOptions, setLevelOptions] = useState<number[]>([]);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const endpoint = `${API}/api/master/${tab.endpoint}`;

  // ===================== FETCH =====================
  const fetchAll = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: String(PER_PAGE) });
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter !== 'all') params.append('is_active', statusFilter === 'active' ? 'true' : 'false');
      if (typeFilter) params.append(activeTab === 'skill' ? 'category' : 'department', typeFilter);
      if (activeTab === 'education' && levelFilter) params.append('level', levelFilter);

      const res = await fetch(`${API}/api/master/${TABS[activeTab].endpoint}?${params.toString()}`);
      const json = await res.json();
      if (json.status === 'success') {
        setData(json.data.data);
        setPagination({ currentPage: json.data.current_page, lastPage: json.data.last_page, total: json.data.total });
        setSelectedIds([]);
      }
    } catch (e) {
      console.error('Failed to fetch master data:', e);
      toast.error('Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, statusFilter, typeFilter, levelFilter]);

  useEffect(() => {
    const t = setTimeout(() => fetchAll(1), 250); // debounce ketikan
    return () => clearTimeout(t);
  }, [fetchAll]);

  // Opsi filter kategori/departemen/level sesuai tab
  useEffect(() => {
    const get = (path: string) => fetch(`${API}/api/master/${path}`).then((r) => r.json()).then((j) => (j.status === 'success' ? j.data : []));
    if (activeTab === 'skill' || activeTab === 'position') {
      get(activeTab === 'skill' ? 'skills/categories' : 'positions/departments').then(setTypeOptions).catch(() => setTypeOptions([]));
    }
    if (activeTab === 'education') {
      get('education-levels/list').then(setLevelOptions).catch(() => setLevelOptions([]));
    }
  }, [activeTab]);

  // ===================== CRUD =====================
  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(editingId ? `${endpoint}/${editingId}` : endpoint, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        // Rule `boolean` Laravel menolak string "true"/"false" — kirim boolean asli.
        body: JSON.stringify({ ...formData, is_active: formData.is_active === 'true' || formData.is_active === '1' }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.errors ? (Object.values(json.errors).flat() as string[]).join(', ') : json.message || 'Gagal menyimpan.');
        return;
      }
      toast.success(json.message || 'Tersimpan.');
      setFormOpen(false);
      fetchAll(editingId ? pagination.currentPage : 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: MasterItem) => {
    if (!(await confirm({ title: `Hapus "${item.name}"?`, message: `Data ${tab.noun} ini akan dihapus dari master.`, confirmLabel: 'Hapus', tone: 'danger' }))) return;
    try {
      const res = await fetch(`${endpoint}/${item.id}`, { method: 'DELETE', headers: { Accept: 'application/json' } });
      if (res.ok) {
        toast.success('Data dihapus.');
        fetchAll(pagination.currentPage);
      } else {
        toast.error('Gagal menghapus data.');
      }
    } catch {
      toast.error('Gagal menghapus data.');
    }
  };

  const handleToggleStatus = async (item: MasterItem) => {
    const next = !item.is_active;
    setData((prev) => prev.map((x) => (x.id === item.id ? { ...x, is_active: next } : x))); // optimistis
    try {
      const res = await fetch(`${endpoint}/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ is_active: next }),
      });
      if (!res.ok) throw new Error();
      toast.success(`"${item.name}" ${next ? 'diaktifkan' : 'dinonaktifkan'}.`);
    } catch {
      setData((prev) => prev.map((x) => (x.id === item.id ? { ...x, is_active: item.is_active } : x)));
      toast.error('Gagal mengubah status.');
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!(await confirm({ title: `Hapus ${selectedIds.length} ${tab.noun}?`, message: 'Data terpilih akan dihapus dari master.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    setSaving(true);
    try {
      const res = await fetch(`${endpoint}/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(json.message || 'Data terpilih dihapus.');
        setSelectedIds([]);
        fetchAll(1);
      } else {
        toast.error(json.message || 'Gagal menghapus data terpilih.');
      }
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setSaving(false);
    }
  };

  const switchTab = (key: TabKey) => {
    setActiveTab(key);
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('');
    setLevelFilter('');
    setTypeOptions([]);
    setLevelOptions([]);
    setFormOpen(false);
  };

  const openAddForm = () => {
    setEditingId(null);
    setFormData({ is_active: 'true' });
    setFormOpen(true);
  };

  const openEditForm = (item: MasterItem) => {
    setEditingId(item.id);
    setFormData(Object.fromEntries(Object.entries(item).map(([k, v]) => [k, v == null ? '' : String(v)])));
    setFormOpen(true);
  };

  const field = (key: string, label: string, opts: { type?: string; placeholder?: string; icon?: string } = {}) => (
    <div>
      <label htmlFor={`md-${key}`} className="field-label">{label}</label>
      <div className="field">
        <span className="material-symbols-outlined field-icon">{opts.icon ?? 'edit'}</span>
        <input
          id={`md-${key}`}
          type={opts.type ?? 'text'}
          required={key === 'name'}
          value={formData[key] || ''}
          onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
          placeholder={opts.placeholder}
          className="field-input"
        />
      </div>
    </div>
  );

  const allChecked = data.length > 0 && selectedIds.length === data.length;

  // ===================== RENDER =====================
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4 hbm-reveal">
        <div>
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">Master Data</h1>
          <p className="mt-1 text-sm text-on-surface-variant">Data referensi yang dipakai form pelamar & kampanye.</p>
        </div>
        <Button icon="add" onClick={openAddForm} className="max-sm:w-full">Tambah {tab.noun}</Button>
      </header>

      {/* Tab — digeser horizontal di HP, indikator meluncur */}
      <nav className="-mx-4 overflow-x-auto px-4 scrollbar-hide md:mx-0 md:px-0" aria-label="Jenis master data">
        <div className="inline-flex gap-1 rounded-2xl bg-white p-1.5 shadow-float">
          {TAB_KEYS.map((key) => {
            const active = key === activeTab;
            return (
              <button
                key={key}
                onClick={() => switchTab(key)}
                aria-current={active ? 'page' : undefined}
                className={clsx('relative flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors', active ? 'text-on-primary' : 'text-on-surface-variant hover:text-primary')}
              >
                {active && <motion.span layoutId="master-tab" transition={springSnappy} className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/25" />}
                <span className="material-symbols-outlined relative text-[20px]">{TABS[key].icon}</span>
                <span className="relative">{TABS[key].label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Filter */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_11rem_13rem]">
        <div className="field col-span-2 shadow-float lg:col-span-1">
          <span className="material-symbols-outlined field-icon">search</span>
          <input
            type="search"
            placeholder={`Cari ${tab.noun}…`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="field-input min-h-11"
            aria-label={`Cari ${tab.noun}`}
          />
        </div>
        <Select
          ariaLabel="Status"
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as typeof statusFilter)}
          options={[{ value: 'all', label: 'Semua status' }, { value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]}
          className="shadow-float"
        />
        {(activeTab === 'skill' || activeTab === 'position') && (
          <Select
            ariaLabel={activeTab === 'skill' ? 'Kategori' : 'Departemen'}
            value={typeFilter}
            onChange={setTypeFilter}
            options={[{ value: '', label: `Semua ${activeTab === 'skill' ? 'kategori' : 'departemen'}` }, ...typeOptions.map((o) => ({ value: o, label: o }))]}
            className="shadow-float"
          />
        )}
        {activeTab === 'education' && (
          <Select
            ariaLabel="Level"
            value={levelFilter}
            onChange={setLevelFilter}
            options={[{ value: '', label: 'Semua level' }, ...levelOptions.map((l) => ({ value: String(l), label: `Level ${l}` }))]}
            className="shadow-float"
          />
        )}
      </div>

      {/* Daftar */}
      <section className="rounded-2xl bg-white shadow-float">
        <div className="flex items-center gap-3 border-b border-outline-variant/30 px-2 py-2 md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,14rem)_7rem_6.5rem]">
          <label className="flex h-11 w-11 cursor-pointer items-center justify-center">
            <input type="checkbox" checked={allChecked} onChange={() => setSelectedIds(allChecked ? [] : data.map((i) => i.id))} className="h-4 w-4 rounded accent-primary" aria-label="Pilih semua" />
          </label>
          <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">{tab.label}</span>
          <span className="hidden text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:block">{tab.detailLabel ?? ''}</span>
          <span className="hidden text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:block">Aktif</span>
          <span className="ml-auto text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:ml-0 md:text-right">{pagination.total} data</span>
        </div>

        {loading && data.length === 0 ? (
          <div className="space-y-3 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : data.length === 0 ? (
          <EmptyState
            icon={tab.icon}
            title={`Belum ada ${tab.noun}`}
            description={searchQuery || statusFilter !== 'all' || typeFilter || levelFilter ? 'Coba sesuaikan pencarian atau filter.' : `Tambahkan ${tab.noun} pertama untuk dipakai di form.`}
            action={<Button variant="secondary" icon="add" onClick={openAddForm}>Tambah {tab.noun}</Button>}
          />
        ) : (
          <ul className={clsx('divide-y divide-outline-variant/20 transition-opacity', loading && 'opacity-60')}>
            <AnimatePresence initial={false} mode="popLayout">
              {data.map((item, i) => {
                const checked = selectedIds.includes(item.id);
                const detail = tab.detail?.(item);
                return (
                  <motion.li
                    key={`${activeTab}-${item.id}`}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { ...springSoft, delay: Math.min(i, 10) * 0.025 } }}
                    exit={{ opacity: 0 }}
                    className={clsx('flex items-center gap-3 px-2 py-2 md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,14rem)_7rem_6.5rem]', checked && 'bg-error/[0.04]')}
                  >
                    <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setSelectedIds((prev) => (prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]))}
                        className="h-4 w-4 rounded accent-primary"
                        aria-label={`Pilih ${item.name}`}
                      />
                    </label>
                    <div className="min-w-0 flex-1">
                      <p className={clsx('truncate text-[15px] font-bold md:text-sm', item.is_active ? 'text-on-surface' : 'text-outline line-through decoration-outline-variant')}>{item.name}</p>
                      {detail && <p className="truncate text-[13px] text-on-surface-variant md:hidden">{detail}</p>}
                    </div>
                    <p className="hidden truncate text-sm text-on-surface-variant md:block">{detail || '—'}</p>
                    <Switch
                      checked={item.is_active}
                      onChange={() => handleToggleStatus(item)}
                      className="group relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-outline-variant transition-colors data-[checked]:bg-success"
                    >
                      <span className="sr-only">Aktif</span>
                      <span className="inline-block h-5 w-5 translate-x-1 rounded-full bg-white shadow transition-transform group-data-[checked]:translate-x-6" />
                    </Switch>
                    <div className="flex shrink-0 justify-end">
                      <button onClick={() => openEditForm(item)} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary" aria-label={`Edit ${item.name}`}>
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </button>
                      <button onClick={() => handleDelete(item)} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-error/8 hover:text-error" aria-label={`Hapus ${item.name}`}>
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}

        {pagination.lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-outline-variant/30 px-4 py-3">
            <p className="text-xs text-on-surface-variant">Halaman <span className="font-bold text-on-surface">{pagination.currentPage}</span> dari {pagination.lastPage}</p>
            <div className="flex gap-1">
              <button onClick={() => fetchAll(pagination.currentPage - 1)} disabled={pagination.currentPage === 1 || loading} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary disabled:opacity-30" aria-label="Halaman sebelumnya">
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button onClick={() => fetchAll(pagination.currentPage + 1)} disabled={pagination.currentPage === pagination.lastPage || loading} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary disabled:opacity-30" aria-label="Halaman berikutnya">
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Aksi massal melayang */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            className="fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.5rem)] z-40 flex items-center gap-3 rounded-2xl bg-inverse-surface px-4 py-3 text-inverse-on-surface shadow-float-hover md:inset-x-auto md:bottom-6 md:right-8 md:min-w-[24rem]"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={springSoft}
          >
            <span className="text-sm font-bold tabular-nums">{selectedIds.length} dipilih</span>
            <button onClick={() => setSelectedIds([])} className="min-h-9 px-2 text-sm font-semibold text-inverse-on-surface/70 underline underline-offset-2">Batal</button>
            <Button variant="danger" size="sm" icon="delete_sweep" loading={saving} onClick={handleBulkDelete} className="ml-auto">Hapus</Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form tambah / edit */}
      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? `Edit ${tab.noun}` : `Tambah ${tab.noun}`}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button type="submit" form="master-form" icon="save" loading={saving} className="flex-1">{editingId ? 'Perbarui' : 'Simpan'}</Button>
          </>
        }
      >
        <form id="master-form" onSubmit={handleSave} className="space-y-4">
          {field('name', `Nama ${tab.noun}`, { placeholder: tab.placeholder, icon: tab.icon })}
          {activeTab === 'education' && field('level', 'Level urutan', { type: 'number', placeholder: 'Makin tinggi = jenjang makin tinggi', icon: 'stairs' })}
          {activeTab === 'jobTitle' && field('description', 'Deskripsi', { placeholder: 'Keterangan singkat jabatan', icon: 'notes' })}
          {activeTab === 'position' && (
            <SmartAutocomplete
              label="Departemen"
              value={formData.department || ''}
              onChange={(val) => setFormData({ ...formData, department: val })}
              apiEndpoint="/master/departments"
              storeEndpoint="/master/departments"
              placeholder="Pilih atau tambah departemen…"
            />
          )}
          {activeTab === 'skill' && (
            <div>
              <span className="field-label">Kategori</span>
              <Select
                ariaLabel="Kategori"
                value={formData.category || ''}
                onChange={(v) => setFormData({ ...formData, category: v })}
                options={[{ value: '', label: 'Pilih kategori' }, ...SKILL_CATEGORIES.map((c) => ({ value: c, label: c }))]}
              />
            </div>
          )}
          <div>
            <span className="field-label">Status</span>
            <SegmentedControl
              ariaLabel="Status"
              value={String(formData.is_active ?? 'true') === 'false' || String(formData.is_active) === '0' ? 'false' : 'true'}
              onChange={(v) => setFormData({ ...formData, is_active: v })}
              options={[{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }]}
            />
          </div>
        </form>
      </Sheet>
    </div>
  );
}
