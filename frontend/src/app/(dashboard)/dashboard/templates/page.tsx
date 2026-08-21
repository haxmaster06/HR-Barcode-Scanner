'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import QuestionBuilder from '@/components/dashboard/QuestionBuilder';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

interface TemplateItem {
  id: number;
  question: string;
  type: string;
  options: string[] | null;
  weight: number;
  step: number;
  sort_order: number;
  scoring_rules: Record<string, number> | null;
  parent_item_id: number | null;
  logic_rules: { trigger_value: string } | null;
}

interface Template {
  id: number;
  name: string;
  description: string | null;
  is_default: boolean;
  items_count?: number;
  items?: TemplateItem[];
  created_at: string;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Form
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [saving, setSaving] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/questionnaire-templates`);
      const json = await res.json();
      if (json.status === 'success') setTemplates(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const fetchDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`${API}/api/questionnaire-templates/${id}`);
      const json = await res.json();
      if (json.status === 'success') setSelectedTemplate(json.data);
    } catch (e) { console.error(e); }
    finally { setDetailLoading(false); }
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const url = editingId ? `${API}/api/questionnaire-templates/${editingId}` : `${API}/api/questionnaire-templates`;
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ name: formName, description: formDesc }),
      });
      const json = await res.json();
      if (res.ok) {
        setToast({ message: json.message, type: 'success' });
        setShowForm(false); setEditingId(null); setFormName(''); setFormDesc('');
        fetchTemplates();
      } else {
        setToast({ message: json.message || 'Gagal', type: 'error' });
      }
    } catch { setToast({ message: 'Gagal menyimpan', type: 'error' }); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus template ini beserta seluruh pertanyaannya?')) return;
    try {
      const res = await fetch(`${API}/api/questionnaire-templates/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setToast({ message: 'Template dihapus', type: 'success' });
        if (selectedTemplate?.id === id) setSelectedTemplate(null);
        fetchTemplates();
      }
    } catch { setToast({ message: 'Gagal menghapus', type: 'error' }); }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Hapus ${selectedIds.size} template yang dipilih?`)) return;
    
    setBulkDeleting(true);
    try {
      const res = await fetch(`${API}/api/questionnaire-templates/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      const json = await res.json();
      if (res.ok) {
        setToast({ message: json.message, type: 'success' });
        setSelectedIds(new Set());
        fetchTemplates();
      } else {
        setToast({ message: json.message || 'Gagal menghapus masal', type: 'error' });
      }
    } catch {
      setToast({ message: 'Error koneksi database', type: 'error' });
    } finally {
      setBulkDeleting(false);
    }
  };

  const filteredTemplates = templates.filter(t =>
    !searchQuery.trim() ||
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleSelectOne = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredTemplates.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTemplates.map(t => t.id)));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-surface-container-lowest rounded-lg w-48 mb-2"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-surface-container-lowest rounded-xl"></div>)}</div>
          <div className="bg-surface-container-lowest rounded-2xl h-[400px]"></div>
        </div>
      </div>
    );
  }

  if (selectedTemplate) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/15 shadow-sm">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSelectedTemplate(null)} 
              className="w-10 h-10 rounded-xl bg-surface-container-low border border-outline-variant/25 flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-all"
            >
              <span className="material-symbols-outlined text-xl">arrow_back</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                 <h1 className="text-xl font-headline font-bold text-on-surface">{selectedTemplate.name}</h1>
                 <span className="bg-primary/10 text-primary text-[10px] font-black uppercase px-2 py-0.5 rounded-md border border-primary/15 pb-[3px]">
                   TEMPLATE
                 </span>
              </div>
              {selectedTemplate.description && <p className="text-sm text-on-surface-variant mt-0.5">{selectedTemplate.description}</p>}
            </div>
          </div>
        </header>

        {/* Builder */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/15 p-4 sm:p-6 shadow-sm min-h-[600px] mb-8">
          <QuestionBuilder resourceId={selectedTemplate.id} resourceType="template" />
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6 relative pb-20">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-extrabold text-on-surface tracking-tight mb-1">Template Kuesioner</h1>
          <p className="text-on-surface-variant text-sm">Buat dan kelola template pertanyaan untuk digunakan ulang antar kampanye.</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setFormName(''); setFormDesc(''); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dim text-white rounded-xl text-sm font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all w-fit"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          Buat Template
        </button>
      </header>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant text-lg">search</span>
        <input
          type="text" placeholder="Cari template..." value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl text-sm py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all placeholder:text-outline-variant"
        />
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-surface-container-lowest rounded-2xl border border-primary/15 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-on-surface">{editingId ? 'Edit Template' : 'Template Baru'}</h3>
            <button onClick={() => setShowForm(false)} className="text-outline-variant hover:text-on-surface-variant">
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Nama Template</label>
              <input type="text" value={formName} onChange={e => setFormName(e.target.value)} placeholder="Contoh: Template QC Inspector"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all" />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant mb-1.5">Deskripsi</label>
              <input type="text" value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Keterangan singkat"
                className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-bold text-on-surface-variant hover:bg-surface-container-low rounded-xl">Batal</button>
            <button onClick={handleSave} disabled={saving}
              className="px-5 py-2 bg-gradient-to-r from-primary to-primary-dim text-white rounded-xl text-sm font-bold shadow-md disabled:opacity-50 transition-all flex items-center gap-2">
              {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : <span className="material-symbols-outlined text-sm">save</span>}
              {editingId ? 'Perbarui' : 'Simpan'}
            </button>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="items-start">
        {/* Template List */}
        <div className="w-full bg-surface-container-lowest rounded-2xl border border-outline-variant/15 flex flex-col h-[calc(100vh-20rem)] max-h-[600px]">
          <div className="grid grid-cols-12 px-5 py-3 border-b border-outline-variant/15 bg-white/95 backdrop-blur-md rounded-t-2xl items-center sticky top-0 z-10">
            <div className="col-span-12 md:col-span-1 flex items-center">
              <input 
                type="checkbox" 
                checked={selectedIds.size === filteredTemplates.length && filteredTemplates.length > 0}
                onChange={toggleSelectAll}
                className="w-4 h-4 text-primary border-outline-variant/40 rounded focus:ring-primary cursor-pointer"
              />
            </div>
            <div className="hidden md:block col-span-4 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant">Template</div>
            <div className="hidden md:block col-span-3 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant">Dibuat</div>
            <div className="hidden md:block col-span-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant text-center">Pertanyaan</div>
            <div className="hidden md:block col-span-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant text-right pr-2">Aksi</div>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {filteredTemplates.map(tpl => (
              <div key={tpl.id}
                onClick={() => fetchDetail(tpl.id)}
                className={`grid grid-cols-12 px-4 py-3.5 items-center rounded-xl cursor-pointer transition-all duration-200 group ${
                  selectedIds.has(tpl.id) ? 'bg-primary/5 ring-1 ring-primary/15' : 'hover:bg-surface-container-low'
                }`}>
                <div className="col-span-1 border-r border-outline-variant/15 mr-4 h-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
                    <input 
                      type="checkbox" 
                      checked={selectedIds.has(tpl.id)}
                      onChange={() => toggleSelectOne(tpl.id)}
                      className="w-4 h-4 text-primary border-outline-variant/40 rounded focus:ring-primary cursor-pointer"
                    />
                </div>
                <div className="col-span-11 md:col-span-4 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                    selectedIds.has(tpl.id) ? 'bg-surface-container-lowest text-primary' : 'bg-surface-container text-outline-variant'
                  }`}>
                    <span className="material-symbols-outlined text-lg">description</span>
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate transition-colors ${selectedIds.has(tpl.id) ? 'text-primary' : 'text-on-surface'}`}>{tpl.name}</p>
                    {tpl.description && <p className="text-[11px] text-outline-variant truncate">{tpl.description}</p>}
                  </div>
                </div>
                <div className="hidden md:block col-span-3 text-xs text-on-surface-variant">
                  {new Date(tpl.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
                <div className="hidden md:flex col-span-2 justify-center">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-colors ${
                    selectedIds.has(tpl.id) ? 'bg-primary/15 text-primary' : 'bg-primary/10 text-primary'
                  }`}>{tpl.items_count || 0}</span>
                </div>
                <div className="hidden md:flex col-span-2 justify-end gap-1">
                  <button onClick={(e) => { e.stopPropagation(); setEditingId(tpl.id); setFormName(tpl.name); setFormDesc(tpl.description || ''); setShowForm(true); }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-outline-variant hover:bg-surface-container-lowest hover:text-primary opacity-0 group-hover:opacity-100 transition-all border border-transparent hover:border-outline-variant/25" title="Edit">
                    <span className="material-symbols-outlined text-sm">edit</span>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(tpl.id); }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-outline-variant hover:bg-surface-container-lowest hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all border border-transparent hover:border-outline-variant/25" title="Hapus">
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              </div>
            ))}

            {filteredTemplates.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <span className="material-symbols-outlined text-4xl text-outline-variant/70 mb-3">description</span>
                <p className="text-outline-variant text-sm font-medium">Belum ada template.</p>
                <p className="text-outline-variant text-xs">Buat template baru atau simpan dari kampanye existing.</p>
              </div>
            )}
          </div>

          <div className="px-5 py-3 border-t border-outline-variant/15 bg-surface-container-low/50 rounded-b-2xl flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">Total: {filteredTemplates.length} template</span>
            {selectedIds.size > 0 && (
                <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/15 animate-in fade-in zoom-in duration-200">
                    {selectedIds.size} dipilih
                </span>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-8 max-md:bottom-24 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] bg-slate-900/90 backdrop-blur-xl border border-slate-700/50 px-4 sm:px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-3 sm:gap-6 animate-in slide-in-from-bottom-8 duration-500 ease-out">
          <div className="flex items-center gap-3 pr-6 border-r border-slate-700">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-black">
              {selectedIds.size}
            </div>
            <p className="text-xs font-bold text-white/70 uppercase tracking-widest leading-none">Template Terpilih</p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
                disabled={bulkDeleting}
                onClick={() => setSelectedIds(new Set())}
                className="px-4 py-2 text-xs font-bold text-white/60 hover:text-white transition-colors"
            >
                Batal
            </button>
            <button
                disabled={bulkDeleting}
                onClick={handleBulkDelete}
                className="flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-500/20 active:scale-95 transition-all disabled:opacity-50"
            >
                {bulkDeleting ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                    <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
                )}
                Hapus Sekaligus
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 max-md:bottom-24 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-bottom-4 duration-300 ${
          toast.type === 'success' ? 'bg-slate-800 text-white' : 'bg-rose-600 text-white'
        }`}>
          <span className="material-symbols-outlined text-lg">{toast.type === 'success' ? 'check_circle' : 'error'}</span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
