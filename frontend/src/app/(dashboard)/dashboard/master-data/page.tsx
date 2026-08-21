'use client';

import { useState, useEffect, useCallback } from 'react';
import SmartAutocomplete from '@/components/dashboard/shared/SmartAutocomplete';

// ===================== TYPES =====================
interface EducationLevel {
  id: number;
  name: string;
  level: number;
  is_active: boolean;
}

interface JobTitle {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
}

interface Position {
  id: number;
  name: string;
  department: string | null;
  is_active: boolean;
}

interface Skill {
  id: number;
  name: string;
  category: string | null;
  is_active: boolean;
}

type TabKey = 'education' | 'jobTitle' | 'position' | 'skill' | 'department';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

// ===================== COMPONENT =====================
export default function MasterDataPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('education');
  
  // Data state
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
    perPage: 10
  });

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [typeFilter, setTypeFilter] = useState(''); // Category for skills or Department for positions
  const [levelFilter, setLevelFilter] = useState(''); // Level for education
  const [typeOptions, setTypeOptions] = useState<string[]>([]);
  const [levelOptions, setLevelOptions] = useState<number[]>([]);
  
  // Selection state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  // ===================== FETCH =====================
  const fetchAll = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const endpointMap: Record<TabKey, string> = {
        education: 'education-levels',
        jobTitle: 'job-titles',
        position: 'positions',
        skill: 'skills',
        department: 'departments',
      };

      const params = new URLSearchParams({
        page: page.toString(),
        per_page: pagination.perPage.toString(),
      });

      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter !== 'all') params.append('is_active', statusFilter === 'active' ? 'true' : 'false');
      if (typeFilter) {
        if (activeTab === 'skill') params.append('category', typeFilter);
        if (activeTab === 'position') params.append('department', typeFilter);
      }
      if (activeTab === 'education' && levelFilter) {
        params.append('level', levelFilter);
      }

      const res = await fetch(`${API}/api/master/${endpointMap[activeTab]}?${params.toString()}`);
      const json = await res.json();
      
      if (json.status === 'success') {
        setData(json.data.data);
        setPagination({
          currentPage: json.data.current_page,
          lastPage: json.data.last_page,
          total: json.data.total,
          perPage: json.data.per_page
        });
        setSelectedIds([]);
      }
    } catch (e) {
      console.error('Failed to fetch master data:', e);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, statusFilter, typeFilter, levelFilter, pagination.perPage]);

  useEffect(() => {
    fetchAll(1);
  }, [activeTab, statusFilter, searchQuery, typeFilter, levelFilter]);

  // Fetch unique options (categories/departments/levels)
  useEffect(() => {
    const fetchOptions = async () => {
      // Fetch Category/Department
      if (activeTab === 'skill' || activeTab === 'position') {
        try {
          const endpoint = activeTab === 'skill' ? 'skills/categories' : 'positions/departments';
          const res = await fetch(`${API}/api/master/${endpoint}`);
          const json = await res.json();
          if (json.status === 'success') {
            setTypeOptions(json.data);
          }
        } catch (error) {
          console.error('Failed to fetch type options:', error);
        }
      } else {
        setTypeOptions([]);
      }

      // Fetch Education Levels
      if (activeTab === 'education') {
        try {
          const res = await fetch(`${API}/api/master/education-levels/list`);
          const json = await res.json();
          if (json.status === 'success') {
            setLevelOptions(json.data);
          }
        } catch (error) {
          console.error('Failed to fetch level options:', error);
        }
      } else {
        setLevelOptions([]);
      }
    };
    fetchOptions();
  }, [activeTab]);

  // ===================== CRUD =====================
  const getEndpoint = (tab: TabKey) => {
    const map: Record<TabKey, string> = {
      education: 'education-levels',
      jobTitle: 'job-titles',
      position: 'positions',
      skill: 'skills',
      department: 'departments',
    };
    return `${API}/api/master/${map[tab]}`;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = editingId ? `${getEndpoint(activeTab)}/${editingId}` : getEndpoint(activeTab);
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (!res.ok) {
        const errors = json.errors ? Object.values(json.errors).flat().join(', ') : json.message;
        setToast({ message: `Gagal: ${errors}`, type: 'error' });
        return;
      }

      setToast({ message: json.message || 'Berhasil disimpan', type: 'success' });
      setShowForm(false);
      setEditingId(null);
      setFormData({});
      fetchAll();
    } catch (e) {
      setToast({ message: 'Terjadi kesalahan jaringan', type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: number) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
    try {
      const res = await fetch(`${getEndpoint(activeTab)}/${id}`, {
        method: 'DELETE',
        headers: { 'Accept': 'application/json' },
      });
      if (res.ok) {
        setToast({ message: 'Data berhasil dihapus', type: 'success' });
        fetchAll(pagination.currentPage);
      }
    } catch (e) {
      setToast({ message: 'Gagal menghapus data', type: 'error' });
    }
  };

  const handleToggleStatus = async (item: any) => {
    try {
      const newStatus = !item.is_active;
      const res = await fetch(`${getEndpoint(activeTab)}/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ is_active: newStatus }),
      });
      if (res.ok) {
        setToast({ message: `Status berhasil diubah ke ${newStatus ? 'Aktif' : 'Nonaktif'}`, type: 'success' });
        fetchAll(pagination.currentPage);
      }
    } catch (e) {
      setToast({ message: 'Gagal mengubah status', type: 'error' });
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!confirm(`Hapus ${selectedIds.length} data yang dipilih?`)) return;
    
    setSaving(true);
    try {
      const res = await fetch(`${getEndpoint(activeTab)}/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      
      const json = await res.json();
      if (res.ok) {
        setToast({ message: json.message || 'Batch hapus berhasil', type: 'success' });
        setSelectedIds([]);
        fetchAll(1);
      } else {
        setToast({ message: json.message || 'Gagal hapus batch', type: 'error' });
      }
    } catch (e) {
      setToast({ message: 'Kesalahan jaringan', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === data.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(data.map(i => i.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const openAddForm = () => {
    setEditingId(null);
    setFormData({ is_active: 'true' }); // Default to active (string for form compatibility if needed)
    setShowForm(true);
  };

  const openEditForm = (item: any) => {
    setEditingId(item.id);
    setFormData({ ...item });
    setShowForm(true);
  };

  // ===================== TABS =====================
  const tabs: { key: TabKey; label: string; icon: string }[] = [
    { key: 'education', label: 'Pendidikan', icon: 'school' },
    { key: 'jobTitle', label: 'Jabatan', icon: 'badge' },
    { key: 'position', label: 'Posisi', icon: 'work' },
    { key: 'skill', label: 'Keterampilan', icon: 'psychology' },
    { key: 'department', label: 'Departemen', icon: 'corporate_fare' },
  ];

  // ===================== RENDER FORM FIELDS =====================
  const renderFormFields = () => {
    const statusToggle = (
      <div className="pt-2">
        <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-2.5">Status Aktivitas</label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setFormData({ ...formData, is_active: 'true' })}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all border ${
              (String(formData.is_active) === 'true')
                ? 'bg-emerald-50 border-emerald-200 text-emerald-600 ring-2 ring-emerald-100'
                : 'bg-surface-container-lowest border-outline-variant/25 text-outline-variant hover:border-outline-variant/40'
            }`}
          >
            Aktif
          </button>
          <button
            type="button"
            onClick={() => setFormData({ ...formData, is_active: 'false' })}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all border ${
              (String(formData.is_active) === 'false')
                ? 'bg-rose-50 border-rose-200 text-rose-600 ring-2 ring-rose-100'
                : 'bg-surface-container-lowest border-outline-variant/25 text-outline-variant hover:border-outline-variant/40'
            }`}
          >
            Nonaktif
          </button>
        </div>
      </div>
    );

    switch (activeTab) {
      case 'education':
        return (
          <>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Nama Jenjang</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: D3, S1, S2"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Level Urutan</label>
              <input
                type="number"
                value={formData.level || ''}
                onChange={e => setFormData({ ...formData, level: e.target.value })}
                placeholder="1-10 (semakin tinggi = semakin tinggi jenjang)"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              />
            </div>
            {statusToggle}
          </>
        );
      case 'jobTitle':
        return (
          <>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Nama Jabatan</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Manager, Supervisor"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Deskripsi</label>
              <input
                type="text"
                value={formData.description || ''}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Keterangan singkat jabatan"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              />
            </div>
            {statusToggle}
          </>
        );
      case 'position':
        return (
          <>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Nama Posisi</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Operator Produksi, Staff HRD"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Departemen</label>
              <SmartAutocomplete
                label=""
                value={formData.department || ''}
                onChange={(val) => setFormData({ ...formData, department: val })}
                apiEndpoint="/master/departments"
                storeEndpoint="/master/departments"
                placeholder="Pilih atau tambah departemen..."
              />
            </div>
            {statusToggle}
          </>
        );
      case 'skill':
        return (
          <>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Nama Keterampilan</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: PHP, React, Leadership"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Kategori</label>
              <select
                value={formData.category || ''}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              >
                <option value="">-- Pilih Kategori --</option>
                <option value="Technical">Technical</option>
                <option value="Soft Skill">Soft Skill</option>
                <option value="Business">Business</option>
                <option value="Language">Language</option>
                <option value="Design">Design</option>
                <option value="Tools">Tools</option>
                <option value="Methodology">Methodology</option>
              </select>
            </div>
            {statusToggle}
          </>
        );
      case 'department':
        return (
          <>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Nama Departemen</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Engineering, Marketing, HRD"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all"
              />
            </div>
            {statusToggle}
          </>
        );
    }
  };

  // ===================== RENDER TABLE ROW =====================
  const renderRow = (item: any) => {
    const isSelected = selectedIds.includes(item.id);
    const checkboxCol = (
      <div className="col-span-1 flex items-center justify-center">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => toggleSelect(item.id)}
          className="w-4 h-4 rounded-md border-outline-variant/40 text-primary focus:ring-primary transition-all cursor-pointer"
        />
      </div>
    );

    const statusBadge = (
      <button 
        onClick={() => handleToggleStatus(item)}
        className={`text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all hover:scale-105 active:scale-95 ${
          item.is_active ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' : 'bg-surface-container text-outline-variant hover:bg-surface-container-high'
        }`}
      >
        {item.is_active ? 'Aktif' : 'Nonaktif'}
      </button>
    );

    switch (activeTab) {
      case 'education':
        return (
          <>
            {checkboxCol}
            <div className="col-span-4 md:col-span-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-primary text-lg">school</span>
              </div>
              <span className="text-sm font-bold text-on-surface">{item.name}</span>
            </div>
            <div className="hidden md:flex col-span-3 items-center">
              <span className="bg-primary/10 text-primary text-[10px] font-bold px-2.5 py-1 rounded-lg">Level {item.level}</span>
            </div>
            <div className="hidden md:flex col-span-3 items-center">
              {statusBadge}
            </div>
          </>
        );
      case 'jobTitle':
        return (
          <>
            {checkboxCol}
            <div className="col-span-4 md:col-span-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-amber-500 text-lg">badge</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">{item.name}</p>
                {item.description && <p className="text-[11px] text-outline-variant truncate">{item.description}</p>}
              </div>
            </div>
            <div className="hidden md:flex col-span-3 items-center" />
            <div className="hidden md:flex col-span-3 items-center">
              {statusBadge}
            </div>
          </>
        );
      case 'position':
        return (
          <>
            {checkboxCol}
            <div className="col-span-4 md:col-span-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-blue-500 text-lg">work</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">{item.name}</p>
                {item.department && <p className="text-[11px] text-outline-variant truncate">{item.department}</p>}
              </div>
            </div>
            <div className="hidden md:flex col-span-3 items-center">
              {item.department && (
                <span className="bg-blue-50 text-blue-600 text-[10px] font-bold px-2.5 py-1 rounded-lg">{item.department}</span>
              )}
            </div>
            <div className="hidden md:flex col-span-3 items-center">
              {statusBadge}
            </div>
          </>
        );
      case 'skill':
        return (
          <>
            {checkboxCol}
            <div className="col-span-4 md:col-span-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-purple-500 text-lg">psychology</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">{item.name}</p>
                {item.category && <p className="text-[11px] text-outline-variant truncate">{item.category}</p>}
              </div>
            </div>
            <div className="hidden md:flex col-span-3 items-center">
              {item.category && (
                <span className="bg-purple-50 text-purple-600 text-[10px] font-bold px-2.5 py-1 rounded-lg">{item.category}</span>
              )}
            </div>
            <div className="hidden md:flex col-span-3 items-center">
              {statusBadge}
            </div>
          </>
        );
      case 'department':
        return (
          <>
            {checkboxCol}
            <div className="col-span-4 md:col-span-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-emerald-500 text-lg">corporate_fare</span>
              </div>
              <span className="text-sm font-bold text-on-surface">{item.name}</span>
            </div>
            <div className="hidden md:flex col-span-3 items-center" />
            <div className="hidden md:flex col-span-3 items-center">
              {statusBadge}
            </div>
          </>
        );
    }
  };

  // ===================== COLUMN HEADERS =====================
  const getHeaders = () => {
    switch (activeTab) {
      case 'education': return ['Jenjang', 'Level', 'Status'];
      case 'jobTitle': return ['Jabatan', '', 'Status'];
      case 'position': return ['Posisi', 'Departemen', 'Status'];
      case 'skill': return ['Keterampilan', 'Kategori', 'Status'];
      case 'department': return ['Departemen', '', 'Status'];
    }
  };

  const headers = getHeaders();

  // ===================== LOADING =====================
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-surface-container-lowest rounded-lg w-48 mb-2"></div>
        <div className="h-4 bg-surface-container rounded-lg w-64"></div>
        <div className="flex gap-2">
          {[1, 2, 3].map(i => <div key={i} className="h-10 bg-surface-container-lowest rounded-xl w-32"></div>)}
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-14 bg-surface-container-lowest rounded-xl"></div>)}
        </div>
      </div>
    );
  }

  // ===================== RENDER =====================
  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-extrabold text-on-surface tracking-tight mb-1">Master Data</h1>
          <p className="text-on-surface-variant text-sm">Kelola data referensi untuk Pendidikan, Jabatan, dan Posisi rekrutmen.</p>
        </div>
        <button
          onClick={openAddForm}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dim text-white rounded-xl text-sm font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all w-fit"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          Tambah Data
        </button>
      </header>

      {/* Tabs — 5 tab tidak muat di layar HP, jadi digeser horizontal */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 sm:mx-0 sm:px-0">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => { 
              setActiveTab(tab.key); 
              setSearchQuery(''); 
              setStatusFilter('all');
              setTypeFilter('');
              setLevelFilter('');
              setShowForm(false); 
            }}
            className={`flex items-center gap-2 shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === tab.key
                ? 'bg-surface-container-lowest text-on-surface shadow-sm ring-1 ring-slate-200'
                : 'text-outline-variant hover:text-on-surface-variant hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-lg">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-white/50 p-4 rounded-2xl border border-outline-variant/15">
        <div className="relative flex-1 min-w-[240px] max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant text-lg">search</span>
          <input
            type="text"
            placeholder={`Cari ${tabs.find(t => t.key === activeTab)?.label.toLowerCase()}...`}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl text-sm py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all placeholder:text-outline-variant outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant/25 rounded-xl text-xs font-bold py-2.5 px-4 focus:ring-2 focus:ring-primary/15 transition-all outline-none text-on-surface-variant"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Non-aktif</option>
          </select>

          {(activeTab === 'skill' || activeTab === 'position') && (
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant/25 rounded-xl text-xs font-bold py-2.5 px-4 focus:ring-2 focus:ring-primary/15 transition-all outline-none text-on-surface-variant min-w-32"
            >
              <option value="">Semua {activeTab === 'skill' ? 'Kategori' : 'Departemen'}</option>
              {typeOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          )}

          {activeTab === 'education' && (
            <select
              value={levelFilter}
              onChange={e => setLevelFilter(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant/25 rounded-xl text-xs font-bold py-2.5 px-4 focus:ring-2 focus:ring-primary/15 transition-all outline-none text-on-surface-variant min-w-32"
            >
              <option value="">Semua Level</option>
              {levelOptions.map(opt => (
                <option key={opt} value={opt}>Level {opt}</option>
              ))}
            </select>
          )}
        </div>

        {selectedIds.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="ml-auto flex items-center gap-2 px-4 py-2.5 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-extrabold uppercase tracking-wider hover:bg-rose-100 transition-all animate-in fade-in slide-in-from-right-4 border border-rose-100"
          >
            Hapus {selectedIds.length} Data
            <span className="material-symbols-outlined text-sm">delete_sweep</span>
          </button>
        )}
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-surface-container-lowest rounded-2xl border border-primary/15 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-on-surface">
              {editingId ? 'Edit Data' : 'Tambah Data Baru'}
            </h3>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="text-outline-variant hover:text-on-surface-variant">
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            {renderFormFields()}
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => { setShowForm(false); setEditingId(null); }}
              className="px-4 py-2 text-sm font-bold text-on-surface-variant hover:bg-surface-container-low rounded-xl transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 bg-gradient-to-r from-primary to-primary-dim text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {saving ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                <span className="material-symbols-outlined text-sm">save</span>
              )}
              {editingId ? 'Perbarui' : 'Simpan'}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/15 flex flex-col h-[600px] shadow-sm">
        {/* Sticky Header */}
        <div className="grid grid-cols-12 px-5 py-3 border-b border-outline-variant/15 bg-surface-container-low/50 rounded-t-2xl items-center sticky top-0 z-10">
          <div className="col-span-1 flex items-center justify-center">
            <input
              type="checkbox"
              checked={data.length > 0 && selectedIds.length === data.length}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded-md border-outline-variant/40 text-primary focus:ring-primary transition-all cursor-pointer"
            />
          </div>
          <div className="col-span-4 md:col-span-3 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant">{headers[0]}</div>
          <div className="hidden md:block col-span-3 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant">{headers[1]}</div>
          <div className="hidden md:block col-span-3 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant">{headers[2]}</div>
          <div className="col-span-7 md:col-span-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant text-right pr-2">Aksi</div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
          {data.map((item: any) => (
            <div
              key={item.id}
              className={`grid grid-cols-12 px-4 py-3 items-center rounded-xl transition-all group ${
                selectedIds.includes(item.id) ? 'bg-primary/5 ring-1 ring-primary/15' : 'hover:bg-surface-container-low'
              }`}
            >
              {renderRow(item)}
              <div className="col-span-7 md:col-span-2 flex justify-end gap-1">
                <button
                  onClick={() => openEditForm(item)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-outline-variant hover:bg-surface-container-lowest hover:text-primary opacity-0 group-hover:opacity-100 transition-all shadow-sm border border-transparent hover:border-outline-variant/15"
                  title="Edit"
                >
                  <span className="material-symbols-outlined text-sm">edit</span>
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-outline-variant hover:bg-surface-container-lowest hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all shadow-sm border border-transparent hover:border-outline-variant/15"
                  title="Hapus"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            </div>
          ))}

          {data.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-3xl text-outline-variant/50">
                  {tabs.find(t => t.key === activeTab)?.icon}
                </span>
              </div>
              <p className="text-on-surface-variant text-sm font-bold">Tidak ada data ditemukan</p>
              <p className="text-outline-variant text-xs mt-1">Coba sesuaikan pencarian atau filter Anda</p>
              <button 
                onClick={openAddForm}
                className="mt-6 px-4 py-2 bg-primary/10 text-primary rounded-xl text-xs font-bold hover:bg-primary/15 transition-all"
              >
                Tambah Data Baru
              </button>
            </div>
          )}
        </div>

        {/* Improved Pagination Footer */}
        <div className="px-5 py-3 border-t border-outline-variant/15 bg-surface-container-low/50 rounded-b-2xl flex items-center justify-between">
          <div className="flex items-center gap-4">
             <span className="text-[10px] font-extrabold uppercase tracking-wider text-outline-variant">
              Total: {pagination.total} data
            </span>
            {selectedIds.length > 0 && (
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                {selectedIds.length} Terpilih
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={() => fetchAll(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1 || loading}
              className="p-1.5 rounded-lg hover:bg-surface-container-lowest disabled:opacity-30 transition-all border border-transparent hover:border-outline-variant/25"
            >
              <span className="material-symbols-outlined text-lg">chevron_left</span>
            </button>
            
            <div className="flex items-center gap-1 px-2">
              <span className="text-xs font-bold text-on-surface">{pagination.currentPage}</span>
              <span className="text-[10px] font-bold text-outline-variant">/</span>
              <span className="text-[10px] font-bold text-outline-variant">{pagination.lastPage}</span>
            </div>

            <button
              onClick={() => fetchAll(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.lastPage || loading}
              className="p-1.5 rounded-lg hover:bg-surface-container-lowest disabled:opacity-30 transition-all border border-transparent hover:border-outline-variant/25"
            >
              <span className="material-symbols-outlined text-lg">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 max-md:bottom-24 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-bottom-4 duration-300 ${
          toast.type === 'success' ? 'bg-slate-800 text-white' : 'bg-rose-600 text-white'
        }`}>
          <span className="material-symbols-outlined text-lg">
            {toast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
