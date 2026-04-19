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

  const handleDeleteItem = async (itemId: number) => {
    if (!selectedTemplate) return;
    if (!confirm('Hapus pertanyaan ini dari template?')) return;
    try {
      const res = await fetch(`${API}/api/questionnaire-templates/${selectedTemplate.id}/items/${itemId}`, { method: 'DELETE' });
      if (res.ok) {
        setToast({ message: 'Pertanyaan dihapus', type: 'success' });
        fetchDetail(selectedTemplate.id);
        fetchTemplates();
      }
    } catch { setToast({ message: 'Gagal menghapus', type: 'error' }); }
  };

  const filteredTemplates = templates.filter(t =>
    !searchQuery.trim() ||
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const typeLabel = (type: string) => {
    const map: Record<string, string> = {
      text: 'Teks', textarea: 'Paragraf', multiple_choice: 'Pilihan Ganda',
      checkbox: 'Checkbox', dropdown: 'Dropdown', rating: 'Rating',
      date: 'Tanggal', time: 'Waktu', file: 'File Upload',
    };
    return map[type] || type;
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-white rounded-lg w-48 mb-2"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-white rounded-xl"></div>)}</div>
          <div className="bg-white rounded-2xl h-[400px]"></div>
        </div>
      </div>
    );
  }

  if (selectedTemplate) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSelectedTemplate(null)} 
              className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
            >
              <span className="material-symbols-outlined text-xl">arrow_back</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                 <h1 className="text-xl font-headline font-bold text-slate-800">{selectedTemplate.name}</h1>
                 <span className="bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase px-2 py-0.5 rounded-md border border-indigo-100 pb-[3px]">
                   TEMPLATE
                 </span>
              </div>
              {selectedTemplate.description && <p className="text-sm text-slate-500 mt-0.5">{selectedTemplate.description}</p>}
            </div>
          </div>
        </header>

        {/* Builder */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm min-h-[600px] mb-8">
          <QuestionBuilder resourceId={selectedTemplate.id} resourceType="template" />
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-extrabold text-slate-800 tracking-tight mb-1">Template Kuesioner</h1>
          <p className="text-slate-500 text-sm">Buat dan kelola template pertanyaan untuk digunakan ulang antar kampanye.</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setFormName(''); setFormDesc(''); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 hover:shadow-indigo-300 hover:scale-[1.02] active:scale-[0.98] transition-all w-fit"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          Buat Template
        </button>
      </header>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
        <input
          type="text" placeholder="Cari template..." value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-xl text-sm py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 transition-all placeholder:text-slate-400"
        />
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800">{editingId ? 'Edit Template' : 'Template Baru'}</h3>
            <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400 mb-1.5">Nama Template</label>
              <input type="text" value={formName} onChange={e => setFormName(e.target.value)} placeholder="Contoh: Template QC Inspector"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 transition-all" />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400 mb-1.5">Deskripsi</label>
              <input type="text" value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Keterangan singkat"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 transition-all" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-xl">Batal</button>
            <button onClick={handleSave} disabled={saving}
              className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl text-sm font-bold shadow-md disabled:opacity-50 transition-all flex items-center gap-2">
              {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : <span className="material-symbols-outlined text-sm">save</span>}
              {editingId ? 'Perbarui' : 'Simpan'}
            </button>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="items-start">
        {/* Template List */}
        <div className="w-full bg-white rounded-2xl border border-slate-100 flex flex-col h-[calc(100vh-20rem)] max-h-[600px]">
          <div className="grid grid-cols-12 px-5 py-3 border-b border-slate-100 bg-white/95 backdrop-blur-md rounded-t-2xl items-center sticky top-0 z-10">
            <div className="col-span-12 md:col-span-5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">Template</div>
            <div className="hidden md:block col-span-3 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">Dibuat</div>
            <div className="hidden md:block col-span-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400 text-center">Pertanyaan</div>
            <div className="hidden md:block col-span-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400 text-right pr-2">Aksi</div>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {filteredTemplates.map(tpl => (
              <div key={tpl.id}
                onClick={() => fetchDetail(tpl.id)}
                className={`grid grid-cols-12 px-4 py-3.5 items-center rounded-xl cursor-pointer transition-all duration-200 group hover:bg-slate-50`}>
                <div className="col-span-12 md:col-span-5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-slate-100 group-hover:bg-indigo-50 transition-colors">
                    <span className="material-symbols-outlined text-lg text-slate-400 group-hover:text-indigo-400 transition-colors">description</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate text-slate-700 group-hover:text-indigo-600 transition-colors">{tpl.name}</p>
                    {tpl.description && <p className="text-[11px] text-slate-400 truncate">{tpl.description}</p>}
                  </div>
                </div>
                <div className="hidden md:block col-span-3 text-xs text-slate-500">
                  {new Date(tpl.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
                <div className="hidden md:flex col-span-2 justify-center">
                  <span className="bg-indigo-50 text-indigo-600 text-xs font-bold px-2.5 py-1 rounded-lg">{tpl.items_count || 0}</span>
                </div>
                <div className="hidden md:flex col-span-2 justify-end gap-1">
                  <button onClick={(e) => { e.stopPropagation(); setEditingId(tpl.id); setFormName(tpl.name); setFormDesc(tpl.description || ''); setShowForm(true); }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-all" title="Edit">
                    <span className="material-symbols-outlined text-sm">edit</span>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(tpl.id); }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all" title="Hapus">
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              </div>
            ))}

            {filteredTemplates.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-300 mb-3">description</span>
                <p className="text-slate-400 text-sm font-medium">Belum ada template.</p>
                <p className="text-slate-400 text-xs">Buat template baru atau simpan dari kampanye existing.</p>
              </div>
            )}
          </div>

          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl">
            <span className="text-xs font-semibold text-slate-500">Total: {filteredTemplates.length} template</span>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-bottom-4 duration-300 ${
          toast.type === 'success' ? 'bg-slate-800 text-white' : 'bg-rose-600 text-white'
        }`}>
          <span className="material-symbols-outlined text-lg">{toast.type === 'success' ? 'check_circle' : 'error'}</span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
