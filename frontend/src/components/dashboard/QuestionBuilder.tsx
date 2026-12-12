'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import Sheet from '@/components/ui/Sheet';
import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { useConfirm } from '@/components/ui/ConfirmProvider';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

type Question = {
  id?: number;
  question: string;
  type: string;
  parent_id: number | null;
  logic_rules: {
    trigger_value: string | string[];
  } | null;
  options: string[] | null;
  weight: number;
  scoring_rules: Record<string, number> | null;
  step: number;
  is_scored?: boolean;
  layout_type?: string;
  media_path?: string | null;
  media_file?: File | null;
};

type TemplateSummary = {
  id: number;
  name: string;
  description: string | null;
  items_count: number;
};

// === Sortable Question Item (DnD) ===
function SortableQuestionItem({ question: q, index: idx, resourceScoringEnabled, onDelete }: {
  question: Question;
  index: number;
  resourceScoringEnabled: boolean;
  onDelete: (id: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: String(q.id) });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  const hasParent = !!q.parent_id;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative group bg-surface-container-lowest border border-outline-variant/40 p-3 sm:p-4 rounded-xl flex items-center gap-2 sm:gap-3 hover:border-primary/40 hover:shadow-sm transition-all ${hasParent ? 'ml-5 sm:ml-8 border-l-3 border-l-primary/30' : ''} ${isDragging ? 'shadow-xl ring-2 ring-primary/30' : ''}`}
    >
      {hasParent && (
        <div className="absolute top-1/2 -left-5 -translate-y-1/2 w-5 h-[2px] bg-primary/20"></div>
      )}

      {/* Drag Handle */}
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing w-7 h-9 flex items-center justify-center text-outline hover:text-primary transition-colors shrink-0 rounded-lg hover:bg-primary/5 touch-none"
        title="Seret untuk mengubah urutan"
      >
        <span className="material-symbols-outlined text-lg">drag_indicator</span>
      </button>

      {/* Number Badge */}
      <div className="bg-primary/8 rounded-xl w-9 h-9 flex items-center justify-center shrink-0 type-meta font-black text-primary border border-primary/5">
        {idx + 1}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
          <span className="bg-secondary-container text-on-secondary-container text-[8px] px-1.5 py-0.5 rounded uppercase font-black tracking-wider border border-outline-variant/20">
            {q.type.replace('_', ' ')}
          </span>
          {hasParent && (
            <span className="bg-tertiary-container text-on-tertiary-container text-[8px] px-1.5 py-0.5 rounded uppercase font-black tracking-wider flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[9px]">subdirectory_arrow_right</span>
              Sub
            </span>
          )}
        </div>
        <p className="font-bold text-on-surface type-body tracking-tight mb-1">{q.question}</p>
        {q.media_path && (
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-primary uppercase tracking-widest bg-primary/5 px-2 py-0.5 rounded-md inline-flex border border-primary/20 mb-1">
            <span className="material-symbols-outlined text-[10px]">image</span> Gambar Tersisip
          </div>
        )}
        {hasParent && (
          <p className="text-[9px] text-primary font-medium mt-0.5 italic">Tampil jika Induk = &quot;{q.logic_rules?.trigger_value}&quot;</p>
        )}
      </div>

      {/* Meta & Delete */}
      <div className="flex items-center gap-3 shrink-0">
        {resourceScoringEnabled && (
          /* di HP rail kanan menggencet teks pertanyaan sampai ~40px — sembunyikan
             seperti blok "Weighted" di bawah; statusnya tetap terlihat saat diedit */
          <div className="hidden sm:flex flex-col items-end mr-2">
            {q.is_scored ? (
              <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-black border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Scored
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 type-meta text-on-surface-variant px-2 py-0.5 rounded-full font-bold ring-1 ring-inset ring-outline-variant/50">
                <span className="w-1.5 h-1.5 rounded-full bg-outline"></span> No Score
              </span>
            )}
          </div>
        )}
        {q.scoring_rules && Object.keys(q.scoring_rules).length > 0 && q.is_scored && (
          <div className="text-right hidden sm:flex flex-col items-end">
            <span className="text-[8px] font-bold text-outline uppercase tracking-tight">Weighted</span>
            <span className="type-meta font-black text-primary">{Object.keys(q.scoring_rules).length} Rules</span>
          </div>
        )}
        <button onClick={() => q.id && onDelete(q.id)} className="opacity-0 group-hover:opacity-100 w-8 h-8 flex items-center justify-center text-error hover:bg-error/10 rounded-lg transition-all">
          <span className="material-symbols-outlined text-lg">delete</span>
        </button>
      </div>
    </div>
  );
}

export default function QuestionBuilder({ resourceId, resourceType = 'campaign', resourceScoringEnabled = true }: { resourceId: number, resourceType?: 'campaign' | 'template', resourceScoringEnabled?: boolean }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  
  // States for new question
  const [showAddForm, setShowAddForm] = useState(false);
  const [newQuestion, setNewQuestion] = useState<Question>({
    question: '',
    type: 'text',
    parent_id: null,
    logic_rules: null,
    options: null,
    weight: 1,
    scoring_rules: null,
    step: 3,
    is_scored: false,
    layout_type: 'default',
    media_file: null
  });
  const [tempOption, setTempOption] = useState('');
  const [tempScore, setTempScore] = useState(0);

  // Template states
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [showLoadTemplateModal, setShowLoadTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [templateList, setTemplateList] = useState<TemplateSummary[]>([]);
  const [templateSaving, setTemplateSaving] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [applyMode, setApplyMode] = useState<'replace' | 'append'>('replace');
  const confirm = useConfirm();

  useEffect(() => {
    fetchQuestions();
  }, [resourceId, resourceType]);


  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const url = resourceType === 'template'
        ? `${API}/api/questionnaire-templates/${resourceId}`
        : `${API}/api/campaigns/${resourceId}/questions`;
        
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const json = await res.json();
      if (json.status === 'success') {
        if (resourceType === 'template') {
          const mappedItems = (json.data.items || []).map((item: any) => ({
            ...item,
            parent_id: item.parent_item_id
          }));
          setQuestions(mappedItems);
        } else {
          setQuestions(json.data || []);
        }
      }
    } catch (e) {
      console.error('Failed to load questions:', e);
    } finally {
      setLoading(false);
    }
  };

  // ===== TEMPLATE HANDLERS =====
  const fetchTemplateList = async () => {
    setTemplateLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${API}/api/questionnaire-templates`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const json = await res.json();
      if (json.status === 'success') setTemplateList(json.data);
    } catch (e) { console.error(e); }
    finally { setTemplateLoading(false); }
  };

  const handleSaveAsTemplate = async () => {
    if (!templateName.trim()) {
      toast.error('Nama template wajib diisi.');
      return;
    }
    setTemplateSaving(true);
    try {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${API}/api/questionnaire-templates/from-campaign/${resourceId}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: templateName, description: templateDesc }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(json.message || 'Template disimpan.');
        setShowSaveTemplateModal(false);
        setTemplateName(''); setTemplateDesc('');
      } else {
        toast.error(json.message || 'Gagal menyimpan template');
      }
    } catch { 
      toast.error('Gagal menyimpan template'); 
    } finally { 
      setTemplateSaving(false); 
    }
  };

  const handleLoadTemplate = async (templateId: number, confirmDuplicates = false) => {
    // Mode dipilih di sheet "Muat template" (dulu lewat popup 3 tombol).
    const mode: 'replace' | 'append' = confirmDuplicates ? 'append' : questions.length > 0 ? applyMode : 'replace';

    setTemplateSaving(true);
    try {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${API}/api/questionnaire-templates/${templateId}/apply/${resourceId}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ mode, confirm_duplicates: confirmDuplicates }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(json.message || 'Template diterapkan.');
        setShowLoadTemplateModal(false);
        fetchQuestions();
      } else {
        if (res.status === 409 && json.type === 'duplicate_check') {
          const ok = await confirm({
            title: 'Ada pertanyaan yang sama',
            message: (
              <>
                <p className="mb-2">Pertanyaan berikut sudah ada di kampanye ini:</p>
                <ul className="mb-2 list-disc space-y-1 pl-5">{json.duplicates.map((d: string) => <li key={d}>{d}</li>)}</ul>
                <p>Tetap gabungkan?</p>
              </>
            ),
            confirmLabel: 'Ya, gabungkan',
          });
          if (ok) {
            handleLoadTemplate(templateId, true);
            return;
          }
        } else {
          toast.error(json.message || 'Gagal menerapkan template');
        }
      }
    } catch { 
      toast.error('Gagal menerapkan template'); 
    } finally { 
      setTemplateSaving(false); 
    }
  };

  const handleAddOption = () => {
    if (tempOption.trim() !== '') {
      const optionText = tempOption.trim();
      setNewQuestion(prev => ({
        ...prev,
        options: [...(prev.options || []), optionText],
        scoring_rules: {
          ...(prev.scoring_rules || {}),
          [optionText]: tempScore
        }
      }));
      setTempOption('');
      setTempScore(0);
    }
  };

  const removeOption = (optionToRemove: string) => {
    setNewQuestion(prev => {
      const newRules = { ...(prev.scoring_rules || {}) };
      delete newRules[optionToRemove];
      return {
        ...prev,
        options: prev.options?.filter(opt => opt !== optionToRemove) || null,
        scoring_rules: newRules
      };
    });
  };

  const handleSaveQuestion = async () => {
    if (!newQuestion.question.trim()) {
      toast.error('Teks pertanyaan wajib diisi.');
      return;
    }
    
    // Check if the question text already exists (case-insensitive, trimmed)
    const isDuplicate = questions.some(q => q.question.trim().toLowerCase() === newQuestion.question.trim().toLowerCase());
    if (isDuplicate) {
      const ok = await confirm({
        title: 'Pertanyaan ini sudah ada',
        message: `"${newQuestion.question.trim()}" sudah ada di kuesioner. Tetap tambahkan?`,
        confirmLabel: 'Ya, tambahkan',
      });
      if (!ok) return;
    }
    
    const payload: any = { ...newQuestion, question: newQuestion.question.trim() };
    
    if (['multiple_choice', 'dropdown', 'checkbox'].includes(newQuestion.type)) {
      if (tempOption.trim() !== '') {
        const optionText = tempOption.trim();
        payload.options = [...(payload.options || []), optionText];
        if (resourceScoringEnabled && payload.is_scored) {
           payload.scoring_rules = { ...(payload.scoring_rules || {}), [optionText]: tempScore };
        }
        // Also update the state for consistency just in case
        setTempOption('');
      }
      
      if (!payload.options || payload.options.length === 0) {
        toast.error('Tipe ini butuh minimal 1 opsi jawaban — ketik opsi lalu tekan "+" atau Enter.');
        return;
      }
    }
    
    try {
      const url = resourceType === 'template'
        ? `${API}/api/questionnaire-templates/${resourceId}/items`
        : `${API}/api/campaigns/${resourceId}/questions`;
      if (resourceType === 'template' && payload.parent_id !== undefined) {
        payload.parent_item_id = payload.parent_id;
        delete payload.parent_id;
      }

      const hasFile = !!newQuestion.media_file;
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      let body: any;
      let headers: any = { 
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      if (hasFile) {
        body = new FormData();
        Object.keys(payload).forEach(key => {
          if (payload[key] === null || payload[key] === undefined) return;
          if (key === 'options') {
             payload.options.forEach((opt: string) => body.append('options[]', opt));
          } else if (key === 'logic_rules') {
             if (payload.logic_rules.trigger_value) {
                body.append('logic_rules[trigger_value]', payload.logic_rules.trigger_value);
             }
          } else if (key === 'scoring_rules') {
             Object.keys(payload.scoring_rules).forEach(k => {
                body.append(`scoring_rules[${k}]`, payload.scoring_rules[k]);
             });
          } else if (key === 'is_scored') {
             body.append(key, payload[key] ? '1' : '0');
          } else if (key === 'media_file') {
             body.append('media_path', payload[key]);
          } else if (key !== 'media_path') { // we only send media_file as media_path
             body.append(key, payload[key]);
          }
        });
      } else {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(payload);
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body
      });
      const json = await res.json();
      if (json.status === 'success') {
        const savedItem = json.data;
        if (resourceType === 'template') {
           savedItem.parent_id = savedItem.parent_item_id;
        }
        setQuestions([...questions, savedItem]);
        setShowAddForm(false);
        setNewQuestion({ 
          question: '', 
          type: 'text', 
          parent_id: null, 
          logic_rules: null, 
          options: null, 
          weight: 1, 
          scoring_rules: null, 
          step: 3,
          is_scored: false,
          layout_type: 'default',
          media_file: null
        });
      } else {
        toast.error(json.message || 'Gagal menyimpan pertanyaan');
      }
    } catch (e) {
      console.error(e);
      toast.error('Gagal menyimpan pertanyaan');
    }
  };

  const handleDelete = async (questionId: number) => {
    if (!(await confirm({ title: 'Hapus pertanyaan?', message: 'Seluruh pertanyaan lanjutan di bawahnya ikut terhapus permanen.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    
    try {
      const url = resourceType === 'template'
        ? `${API}/api/questionnaire-templates/${resourceId}/items/${questionId}`
        : `${API}/api/campaigns/${resourceId}/questions/${questionId}`;

      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      if (res.ok) {
        setQuestions(questions.filter(q => q.id !== questionId));
        toast.success('Pertanyaan dihapus.');
      }
    } catch(e) {
       console.error("Gagal menghapus:", e);
       toast.error('Gagal menghapus pertanyaan.');
    }
  };

  const handleClearAllQuestions = async () => {
    if (!(await confirm({
      title: resourceType === 'template' ? 'Kosongkan seluruh template?' : 'Kosongkan seluruh pertanyaan?',
      message: `Semua pertanyaan di ${resourceType === 'template' ? 'template' : 'kuesioner kampanye'} ini akan dihapus permanen.`,
      confirmLabel: 'Hapus semua',
      tone: 'danger',
    }))) return;

    setLoading(true);
    try {
      const url = resourceType === 'template'
        ? `${API}/api/questionnaire-templates/${resourceId}/items-all`
        : `${API}/api/campaigns/${resourceId}/questions`;

      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { 
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      const json = await res.json();

      if (res.ok) {
        setQuestions([]);
        toast.success('Kuesioner dikosongkan.');
      } else {
        toast.error(json.message || 'Gagal mengosongkan kuesioner.');
      }
    } catch (e) {
      console.error(e);
      toast.error('Gagal mengosongkan kuesioner.');
    } finally {
      setLoading(false);
    }
  };

  // === DnD Sensors ===
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = questions.findIndex(q => String(q.id) === String(active.id));
    const newIndex = questions.findIndex(q => String(q.id) === String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(questions, oldIndex, newIndex);
    setQuestions(reordered);

    // Persist order to backend
    try {
      const orders = reordered.map((q, idx) => ({ id: q.id!, sort_order: idx }));
      const url = resourceType === 'template'
        ? `${API}/api/questionnaire-templates/${resourceId}/items/reorder`
        : `${API}/api/campaigns/${resourceId}/questions/reorder`;
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ orders })
      });
    } catch (e) {
      console.error('Failed to persist reorder:', e);
    }
  }, [questions, resourceId, resourceType]);

  const getDuplicateQuestions = () => {
    const counts: Record<string, number> = {};
    questions.forEach(q => {
      const text = q.question.trim().toLowerCase();
      counts[text] = (counts[text] || 0) + 1;
    });
    return Object.keys(counts).filter(text => counts[text] > 1);
  };
  const duplicates = getDuplicateQuestions();

  if (loading) return (
    <div className="space-y-3">
      {[1,2,3].map(i => <div key={i} className="hbm-skeleton h-16 w-full rounded-xl"></div>)}
    </div>
  );

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-base font-bold font-headline text-on-surface">Arsitektur Pertanyaan</h3>
          <p className="type-meta text-on-surface-variant">Kelola logika bercabang dan pembobotan nilai kandidat.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Template Buttons */}
          {resourceType === 'campaign' && questions.length > 0 && (
            <button
              onClick={() => { setShowSaveTemplateModal(true); setTemplateName(''); setTemplateDesc(''); }}
              className="flex items-center gap-1.5 bg-surface-container-lowest border border-primary/30 text-primary px-3 py-2 rounded-xl type-meta font-bold hover:bg-primary/5 transition-all"
            >
              <span className="material-symbols-outlined text-base">save</span>
              Simpan Template
            </button>
          )}
          {questions.length > 0 && (
            <button
              onClick={handleClearAllQuestions}
              className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 text-rose-600 px-3 py-2 rounded-xl type-meta font-bold hover:bg-rose-100/50 transition-all shadow-sm"
            >
              <span className="material-symbols-outlined text-base">delete_sweep</span>
              {resourceType === 'template' ? 'Kosongkan Template' : 'Kosongkan Kuesioner'}
            </button>
          )}
          {resourceType === 'campaign' && (
            <button
              onClick={() => { setShowLoadTemplateModal(true); fetchTemplateList(); }}
              className="flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant/40 text-on-surface-variant px-3 py-2 rounded-xl type-meta font-bold hover:border-primary/40 hover:text-primary transition-all"
            >
              <span className="material-symbols-outlined text-base">file_open</span>
              Muat Template
            </button>
          )}
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-1.5 bg-primary text-on-primary px-4 py-2 rounded-xl type-meta font-bold hover:shadow-lg transition-all"
            >
              <span className="material-symbols-outlined text-base">add_circle</span>
              Tambah Pertanyaan
            </button>
          )}
        </div>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-white border border-primary/25 rounded-2xl p-5 shadow-float animate-scale-up">
          {/* Form Header */}
          <div className="flex items-center justify-between mb-5">
            <h4 className="font-headline font-bold type-body text-on-surface">Konfigurasi Pertanyaan Baru</h4>
            <span className="bg-primary/10 text-primary text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">New</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Column: Content */}
            <div className="space-y-4">
              {/* Question Text */}
              <div>
                <label className="qb-label">Pertanyaan</label>
                <textarea 
                  value={newQuestion.question}
                  onChange={e => setNewQuestion({...newQuestion, question: e.target.value})}
                  className="qb-input h-[72px] resize-none"
                  placeholder="Contoh: Apakah Anda bersedia bekerja secara shift?"
                />
              </div>

              {/* Layout & Media Row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="qb-label">Variasi Layout UI</label>
                  <select 
                    value={newQuestion.layout_type || 'default'}
                    onChange={e => setNewQuestion({...newQuestion, layout_type: e.target.value})}
                    className="qb-input"
                  >
                    <option value="default">Default Berurut</option>
                    <option value="split">Split Kiri/Kanan (6:6)</option>
                    <option value="layered">Layering Tumpuk Penuh</option>
                  </select>
                </div>
                <div>
                  <label className="qb-label">Sertakan Gambar Ilustrasi</label>
                  <input 
                    type="file"
                    accept="image/*"
                    onChange={e => setNewQuestion({...newQuestion, media_file: e.target.files?.[0] || null})}
                    className="qb-input pt-[5px]"
                  />
                  <p className="text-[9px] text-outline mt-1 font-medium italic">Opsional (Maks 5MB)</p>
                </div>
              </div>

              {/* Type, Scoring Toggle & Weight Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="qb-label">Tipe Input</label>
                  <select 
                    value={newQuestion.type}
                    onChange={e => setNewQuestion({...newQuestion, type: e.target.value, options: ['multiple_choice', 'dropdown', 'checkbox'].includes(e.target.value) ? [] : null})}
                    className="qb-input"
                  >
                    <option value="text">Teks Singkat</option>
                    <option value="textarea">Paragraf</option>
                    <option value="multiple_choice">Multiple Choice</option>
                    <option value="checkbox">Checkboxes</option>
                    <option value="dropdown">Dropdown</option>
                    <option value="rating">Rating (1-10)</option>
                    <option value="date">Tanggal</option>
                    <option value="time">Waktu</option>
                    <option value="file">File Upload (5MB)</option>
                  </select>
                </div>
                {resourceScoringEnabled && (
                  <div>
                    <label className="qb-label flex items-center justify-between" title="Hitung Poin Otomatis?">
                      <span>Scoring On/Off</span>
                    </label>
                    <label className="flex items-center gap-2 mt-1.5 ml-1 select-none cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 text-primary shrink-0 rounded"
                        checked={newQuestion.is_scored}
                        onChange={(e) => setNewQuestion({...newQuestion, is_scored: e.target.checked})}
                      />
                      <span className="type-meta font-bold font-headline">{newQuestion.is_scored ? 'Aktif' : 'Non-aktif'}</span>
                    </label>
                  </div>
                )}
                {resourceScoringEnabled && newQuestion.is_scored && (
                  <div>
                    <label className="qb-label">Bobot (Weight)</label>
                    <input 
                      type="number"
                      value={newQuestion.weight}
                      onChange={e => setNewQuestion({...newQuestion, weight: parseInt(e.target.value)})}
                      className="qb-input"
                    />
                  </div>
                )}
              </div>

              {/* Logic Branching */}
              <div className="p-3 rounded-xl border border-outline-variant/50">
                <div className="flex items-center gap-1.5 mb-3">
                  <span className="material-symbols-outlined text-primary text-base">account_tree</span>
                  <label className="type-meta font-bold text-on-surface">Logika Percabangan</label>
                  <span className="text-[9px] text-outline ml-auto">Opsional</span>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <p className="text-[9px] uppercase font-bold text-outline mb-1">Muncul Jika:</p>
                    <select 
                      value={newQuestion.parent_id || ''}
                      onChange={e => setNewQuestion({...newQuestion, parent_id: e.target.value ? parseInt(e.target.value) : null, logic_rules: e.target.value ? { trigger_value: '' } : null})}
                      className="qb-input type-meta"
                    >
                      <option value="">Tanpa Kondisi (Akar Utama)</option>
                      {questions.filter(q => ['multiple_choice', 'dropdown', 'checkbox'].includes(q.type)).map(q => (
                        <option key={q.id} value={q.id}>Jika: {q.question.substring(0, 35)}...</option>
                      ))}
                    </select>
                  </div>

                  {newQuestion.parent_id && (() => {
                    const parentQuestion = questions.find(q => q.id === newQuestion.parent_id);
                    const parentOptions = parentQuestion?.options || [];
                    
                    return (
                      <div>
                        <p className="text-[9px] uppercase font-bold text-outline mb-1">Trigger Value:</p>
                        <select 
                          className="qb-input type-meta"
                          value={newQuestion.logic_rules?.trigger_value || ''}
                          onChange={e => setNewQuestion({...newQuestion, logic_rules: { ...newQuestion.logic_rules, trigger_value: e.target.value }})}
                        >
                          <option value="" disabled>Pilih jawaban pemicu...</option>
                          {parentOptions.map((opt, idx) => (
                            <option key={idx} value={opt}>{opt}</option>
                          ))}
                        </select>
                        {parentOptions.length === 0 && (
                           <p className="mt-1 flex items-center gap-1 type-meta font-semibold text-error"><span className="material-symbols-outlined text-[16px]">warning</span>Pertanyaan induk belum punya opsi jawaban.</p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Right Column: Options & Scoring */}
            <div>
              {['multiple_choice', 'dropdown', 'checkbox'].includes(newQuestion.type) ? (
                <div className="bg-white p-4 rounded-2xl border border-outline-variant/50 h-full flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <label className="type-meta font-bold text-on-surface">Opsi & Skor</label>
                    <span className="material-symbols-outlined text-primary text-base">analytics</span>
                  </div>

                  {/* Add Option Row */}
                  <div className="flex gap-1.5 mb-3">
                    <input
                      type="text"
                      value={tempOption}
                      onChange={(e) => setTempOption(e.target.value)}
                      placeholder="Label Opsi..."
                      className="flex-grow qb-input type-meta"
                      onKeyDown={e => e.key === 'Enter' && handleAddOption()}
                    />
                    {resourceScoringEnabled && newQuestion.is_scored && (
                      <input
                        type="number"
                        value={tempScore}
                        onChange={(e) => setTempScore(parseInt(e.target.value))}
                        className="w-14 qb-input type-meta text-center"
                        title="Skor"
                      />
                    )}
                    <button 
                      onClick={handleAddOption} 
                      className="px-3 bg-primary text-on-primary rounded-lg font-bold type-meta hover:shadow-md shrink-0"
                    >
                      +
                    </button>
                  </div>
                  
                  {/* Options List */}
                  <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[200px] pr-1">
                    {newQuestion.options?.length === 0 && (
                      <p className="text-[10px] text-on-surface-variant text-center py-4 italic">Belum ada opsi. Tambahkan di atas.</p>
                    )}
                    {newQuestion.options?.map((opt, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg border border-outline-variant/50 group">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[11px] font-medium text-on-surface truncate">{opt}</span>
                          {resourceScoringEnabled && newQuestion.is_scored && (
                            <span className="bg-primary/10 text-primary text-[9px] px-1.5 py-0.5 rounded-full font-bold shrink-0">+{newQuestion.scoring_rules?.[opt] || 0}</span>
                          )}
                        </div>
                        <button onClick={() => removeOption(opt)} className="opacity-0 group-hover:opacity-100 p-0.5 text-outline hover:text-error transition-all shrink-0">
                          <span className="material-symbols-outlined type-body">close</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-outline-variant/20 rounded-2xl text-center">
                   <span className="material-symbols-outlined text-3xl text-outline mb-2">input</span>
                   <p className="type-meta text-on-surface-variant max-w-[180px]">Tipe ini tidak memerlukan konfigurasi opsi tambahan.</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Action Bar */}
          <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-outline-variant/20">
            <button 
              onClick={() => setShowAddForm(false)}
              className="px-5 py-2 rounded-xl type-meta font-bold text-on-surface-variant hover:bg-primary/5 transition-colors"
            >
              Batal
            </button>
            <button 
              onClick={handleSaveQuestion}
              className="px-5 py-2 rounded-xl type-meta font-bold bg-primary text-on-primary hover:shadow-lg transition-all"
            >
              Simpan & Hubungkan
            </button>
          </div>
        </div>
      )}

      {/* Duplicate Alert Banner */}
      {duplicates.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <span className="material-symbols-outlined text-amber-600 shrink-0 mt-0.5">warning</span>
          <div className="type-meta">
            <p className="font-extrabold uppercase tracking-wider mb-1">Peringatan: Pertanyaan Duplikat Terdeteksi</p>
            <p className="font-medium text-amber-700/95">Terdapat pertanyaan dengan teks yang sama di kuesioner ini. Harap tinjau ulang pertanyaan berikut untuk menghindari kebingungan pelamar:</p>
            <ul className="list-disc pl-5 mt-1.5 space-y-1 font-bold">
              {duplicates.map((text, idx) => {
                const matched = questions.filter(q => q.question.trim().toLowerCase() === text);
                return (
                  <li key={idx}>
                    &quot;{matched[0]?.question}&quot; (Muncul {matched.length} kali)
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-2">
        {questions.length === 0 && !showAddForm ? (
          <div className="flex flex-col items-center justify-center py-14 rounded-2xl border-2 border-dashed border-outline-variant/60">
            <div className="w-14 h-14 bg-primary/8 text-primary rounded-full flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-2xl text-outline">quiz</span>
            </div>
            <h4 className="font-headline font-bold type-body text-on-surface">Mulai Bangun Kuesioner</h4>
            <p className="text-on-surface-variant type-meta mt-1">Gunakan logika bercabang untuk menyaring kandidat terbaik.</p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={questions.map(q => String(q.id))} strategy={verticalListSortingStrategy}>
              {/* grid-cols-1 (bukan grid polos): track auto tidak bisa menyusut di
                  bawah min-content kartu, jadi daftar meluber di layar HP */}
              <div className="grid grid-cols-1 gap-2">
                {questions.map((q, idx) => (
                  <SortableQuestionItem
                    key={q.id}
                    question={q}
                    index={idx}
                    resourceScoringEnabled={resourceScoringEnabled}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* ===== SIMPAN SEBAGAI TEMPLATE ===== */}
      <Sheet
        open={showSaveTemplateModal}
        onClose={() => setShowSaveTemplateModal(false)}
        title="Simpan sebagai template"
        description={`${questions.length} pertanyaan dari kampanye ini disimpan agar bisa dipakai ulang.`}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setShowSaveTemplateModal(false)}>Batal</Button>
            <Button icon="save" className="flex-1" loading={templateSaving} onClick={handleSaveAsTemplate}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="qb-tpl-name" className="field-label">Nama template</label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">description</span>
              <input id="qb-tpl-name" value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="mis. Template QC Inspector" className="field-input" />
            </div>
          </div>
          <div>
            <label htmlFor="qb-tpl-desc" className="field-label">Deskripsi <span className="font-normal text-outline">(opsional)</span></label>
            <div className="field">
              <span className="material-symbols-outlined field-icon">notes</span>
              <input id="qb-tpl-desc" value={templateDesc} onChange={e => setTemplateDesc(e.target.value)} placeholder="Keterangan singkat" className="field-input" />
            </div>
          </div>
        </div>
      </Sheet>

      {/* ===== MUAT TEMPLATE ===== */}
      <Sheet
        open={showLoadTemplateModal}
        onClose={() => setShowLoadTemplateModal(false)}
        title="Muat template"
        description="Pilih template untuk diterapkan ke kampanye ini."
      >
        {questions.length > 0 && (
          <div className="mb-4 space-y-2 rounded-xl border border-amber-300/70 bg-amber-50 p-3">
            <p className="flex items-start gap-2 type-meta font-semibold text-amber-800">
              <span className="material-symbols-outlined text-[18px]">warning</span>
              Kampanye ini sudah punya {questions.length} pertanyaan. Mencampur dua template bisa merusak logika pertanyaan lanjutan.
            </p>
            <SegmentedControl
              ariaLabel="Cara menerapkan template"
              value={applyMode}
              onChange={setApplyMode}
              options={[{ value: 'replace', label: 'Ganti semua' }, { value: 'append', label: 'Tambahkan di akhir' }]}
            />
          </div>
        )}
        {templateLoading ? (
          <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="hbm-skeleton h-14 rounded-xl" />)}</div>
        ) : templateList.length === 0 ? (
          <p className="py-8 text-center type-body text-on-surface-variant">Belum ada template tersedia.</p>
        ) : (
          <ul className="divide-y divide-outline-variant/25">
            {templateList.map(tpl => (
              <li key={tpl.id}>
                <button
                  onClick={() => handleLoadTemplate(tpl.id)}
                  disabled={templateSaving}
                  className="group flex w-full items-center gap-3 py-3 text-left disabled:opacity-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate type-heading text-on-surface group-hover:text-primary">{tpl.name}</span>
                    {tpl.description && <span className="block truncate type-meta text-on-surface-variant">{tpl.description}</span>}
                  </span>
                  <span className="shrink-0 rounded-full px-2.5 py-0.5 type-meta font-bold text-primary ring-1 ring-inset ring-primary/25">{tpl.items_count} soal</span>
                  <span className="material-symbols-outlined text-outline group-hover:text-primary">chevron_right</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <style jsx>{`
        .qb-label {
          display: block;
          font-size: var(--fs-overline);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--color-on-surface-variant);
          margin-bottom: 4px;
          padding-left: 2px;
        }
        .qb-input {
          width: 100%;
          background: var(--color-surface-container-lowest);
          border: 1px solid color-mix(in srgb, var(--color-outline-variant) 40%, transparent);
          color: var(--color-on-surface);
          font-size: var(--fs-body);
          border-radius: 12px;
          padding: 10px 12px;
          min-height: 44px;
          transition: all 0.2s;
          font-weight: 500;
        }
        .qb-input:focus {
          outline: none;
          border-color: var(--color-primary);
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-primary) 15%, transparent);
        }
        .qb-input::placeholder {
          color: var(--color-outline);
        }
      `}</style>
    </div>
  );
}
