'use client';

import { useState, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

const RichTextEditor = ({ value, onChange, placeholder, onPasteBlock }: { value: string, onChange: (val: string) => void, placeholder: string, onPasteBlock: (e: any) => void }) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'w-full min-h-[96px] bg-transparent p-4 outline-none text-sm text-on-surface font-medium prose prose-sm max-w-none prose-p:my-1 prose-li:my-0 focus:ring-0',
      },
      handlePaste: (view, event, slice) => {
        onPasteBlock(event);
        return true; // Prevent default paste
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  if (!editor) return null;

  return (
    <div className="rich-text-editor-container border rounded-xl overflow-hidden bg-surface-container-low border-outline-variant/30 focus-within:border-primary/30 focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-300">
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-outline-variant/20 bg-surface-container/50">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={`p-1.5 rounded hover:bg-surface-container-high transition-colors ${editor.isActive('bold') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Bold">
          <span className="material-symbols-outlined text-[18px]">format_bold</span>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={`p-1.5 rounded hover:bg-surface-container-high transition-colors ${editor.isActive('italic') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Italic">
          <span className="material-symbols-outlined text-[18px]">format_italic</span>
        </button>
        <div className="w-px h-4 bg-outline-variant/30 mx-1"></div>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={`p-1.5 rounded hover:bg-surface-container-high transition-colors ${editor.isActive('bulletList') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Bullet List">
          <span className="material-symbols-outlined text-[18px]">format_list_bulleted</span>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`p-1.5 rounded hover:bg-surface-container-high transition-colors ${editor.isActive('orderedList') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Numbered List">
          <span className="material-symbols-outlined text-[18px]">format_list_numbered</span>
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
};

interface Question {
  id: number;
  question: string;
  type: string;
  parent_id: number | null;
  logic_rules: {
    trigger_value: string | string[];
  } | null;
  options: string[] | null;
  weight: number;
  step: number;
}

interface Step3Props {
  formData: any;
  updateFormData: (data: any) => void;
  campaign: any;
  nextStep?: () => void;
  prevStep?: () => void;
  errors?: Record<string, string>;
}

export default function Step3({ formData, updateFormData, campaign, nextStep, prevStep, errors = {} }: Step3Props) {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [cheatWarnings, setCheatWarnings] = useState(formData.integrity_warnings || 0);
  const [showCheatModal, setShowCheatModal] = useState(false);
  const [cheatReason, setCheatReason] = useState("");
  
  const dynamicQuestions = campaign?.questions || [];

  // --- ANTI-CHEAT ENGINE ---
  const recordCheating = (reason: string) => {
    setCheatReason(reason);
    setShowCheatModal(true);
    const nextWarnings = cheatWarnings + 1;
    setCheatWarnings(nextWarnings);
    updateFormData({ integrity_warnings: nextWarnings });
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab switching detected
        recordCheating("Sistem mendeteksi Anda meninggalkan halaman tes (Tab Switching).");
      }
    };
    
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);
  
  const handlePasteBlock = (e: React.ClipboardEvent) => {
    e.preventDefault();
    recordCheating("Tindakan Paste diblokir. Harap ketik jawaban Anda secara manual.");
  };

  const handleContextMenuBlock = (e: React.MouseEvent) => {
    e.preventDefault();
  };
  // -------------------------

  const handleAnswerChange = (questionId: number, value: any) => {
    const currentAnswers = formData.dynamic_answers || {};
    updateFormData({
      dynamic_answers: {
        ...currentAnswers,
        [questionId]: value
      }
    });
  };

  const handleCheckboxChange = (questionId: number, option: string) => {
    const currentAnswers = formData.dynamic_answers || {};
    const currentList = currentAnswers[questionId] || [];
    
    let newList;
    if (currentList.includes(option)) {
      newList = currentList.filter((o: string) => o !== option);
    } else {
      newList = [...currentList, option];
    }
    
    handleAnswerChange(questionId, newList);
  };

  const handleFileChange = (questionId: number, file: File | null) => {
    if (file && file.size > 5 * 1024 * 1024) {
      alert("Ukuran file maksimal 5MB!");
      return;
    }
    const currentFiles = formData.files || {};
    updateFormData({
      files: {
        ...currentFiles,
        [questionId]: file
      }
    });
  };

  // Visibility Logic
  const isQuestionVisible = (q: Question): boolean => {
    if (!q.parent_id) return true;

    const parent = dynamicQuestions.find((p: Question) => p.id === q.parent_id);
    if (!parent) return false;

    if (!isQuestionVisible(parent)) return false;

    const parentAnswer = formData.dynamic_answers?.[parent.id];
    const trigger = q.logic_rules?.trigger_value;

    if (!parentAnswer || !trigger) return false;

    if (Array.isArray(parentAnswer)) {
      return parentAnswer.includes(trigger as string);
    }

    return String(parentAnswer).toLowerCase() === String(trigger).toLowerCase();
  };

  const visibleQuestions = dynamicQuestions.filter(isQuestionVisible);
  const q = visibleQuestions[currentQIndex];

  const handleNextQ = () => {
    // Basic validation for current question
    const isFile = q.type === 'file';
    const answer = isFile ? formData.files?.[q.id] : formData.dynamic_answers?.[q.id];
    
    if (!answer || (Array.isArray(answer) && answer.length === 0)) {
      // Trigger visual shake or local error
      const element = document.getElementById(`q-container-${q.id}`);
      element?.classList.add('animate-shake', 'border-error');
      setTimeout(() => element?.classList.remove('animate-shake'), 500);
      return;
    }

    if (currentQIndex < visibleQuestions.length - 1) {
      setCurrentQIndex(currentQIndex + 1);
    } else {
      if (nextStep) nextStep();
    }
  };

  const handlePrevQ = () => {
    if (currentQIndex > 0) {
      setCurrentQIndex(currentQIndex - 1);
    } else {
      if (prevStep) prevStep();
    }
  };

  const inputPremiumClass = "w-full bg-surface-container-low border-2 border-outline-variant/60 rounded-xl p-4 focus:ring-4 focus:ring-primary/5 focus:bg-surface-container-lowest focus:border-primary/20 transition-all duration-300 text-on-surface text-sm font-medium outline-none";

  return (
    <div 
      className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full max-w-2xl mx-auto"
      onContextMenu={handleContextMenuBlock} // Prevent right click globally in this step
    >
      {/* Hide parent footer because we use an internal one for Q-pagination */}
      <style jsx global>{`
        footer { display: none !important; }
        .step3-footer { display: flex !important; }
      `}</style>
      
      {/* Anti-Cheat Modal */}
      {showCheatModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest p-8 rounded-3xl max-w-md w-full shadow-2xl border-2 border-error/20 text-center animate-in zoom-in-95">
            <div className="w-16 h-16 bg-error/10 text-error rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="material-symbols-outlined text-4xl">warning</span>
            </div>
            <h3 className="text-xl font-headline font-black text-on-surface mb-2">Peringatan Integritas</h3>
            <p className="text-sm text-on-surface-variant font-medium mb-6">
              {cheatReason}
            </p>
            <div className="bg-surface-container-low p-3 rounded-xl mb-6 border border-outline-variant/20">
               <span className="text-[10px] font-black uppercase tracking-widest text-outline">Tercatat: {cheatWarnings} Peringatan</span>
            </div>
            <button
              onClick={() => setShowCheatModal(false)}
              className="w-full py-3 bg-error text-on-error rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-error/90 active:scale-95 transition-all"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}

      <div className="text-center mb-6">
        <h2 className="text-2xl font-headline font-bold text-on-surface mb-2">Keahlian & Keterampilan</h2>
        <p className="text-on-surface-variant text-sm">Jawab pertanyaan berikut secara akurat sesuai pengalaman Anda.</p>
        
        {/* Progress text for internal questions */}
        {visibleQuestions.length > 0 && (
          <div className="mt-4 inline-flex items-center gap-2 flex-wrap justify-center">
            <div className="px-3 py-1 bg-surface-container rounded-full text-xs font-bold text-primary">
              <span>Bagian {currentQIndex + 1} dari {visibleQuestions.length}</span>
            </div>
            {cheatWarnings > 0 && (
              <div className="px-3 py-1 bg-error/10 border border-error/20 rounded-full text-[10px] font-black uppercase text-error tracking-widest flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]">security</span>
                <span>Proctoring Active</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-8">
        {visibleQuestions.length > 0 && q ? (
          <div key={q.id} id={`q-container-${q.id}`} className="bg-surface-container-lowest p-6 md:p-10 rounded-2xl ambient-shadow border border-outline-variant/20 animate-in fade-in zoom-in-95 duration-300 transition-colors">
            {/* Dynamic Layout Header based on layout_type */}
            {(() => {
              const mediaUrl = q.media_path ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/storage/${q.media_path}` : null;
              
              const QuestionText = ({ align = 'left' }: { align?: 'left' | 'center' }) => (
                <div className={`w-full ${align === 'center' ? 'text-center' : ''}`}>
                  <h3 className="text-lg md:text-xl font-bold font-headline leading-relaxed text-on-background select-none pointer-events-none tracking-tight">{q.question}</h3>
                  {q.parent_id && (
                    <span className="inline-block mt-3 text-[9px] font-bold text-primary uppercase tracking-widest bg-primary/5 px-2.5 py-1 rounded border border-primary/10">Pertanyaan Lanjutan</span>
                  )}
                </div>
              );

              if (!mediaUrl) {
                return (
                  <div className="mb-8">
                    <QuestionText />
                  </div>
                );
              }

              if (q.layout_type === 'split') {
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10 w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="lg:col-span-6 flex items-center justify-center p-4 bg-surface-container-low/40 rounded-[2rem] border border-outline-variant/10 shadow-inner group overflow-hidden">
                      <img 
                        src={mediaUrl} 
                        alt="Ilustrasi Pertanyaan" 
                        className="max-h-[350px] w-auto max-w-full object-contain rounded-xl mix-blend-multiply transition-transform duration-700 ease-out group-hover:scale-105" 
                      />
                    </div>
                    <div className="lg:col-span-6 flex flex-col justify-center px-2">
                      <QuestionText />
                    </div>
                  </div>
                );
              }

              if (q.layout_type === 'layered') {
                return (
                  <div className="flex flex-col gap-6 mb-10 w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="w-full relative rounded-3xl overflow-hidden shadow-2xl shadow-primary/5 border border-outline-variant/20 group bg-surface-container-low/30 flex items-center justify-center p-2 md:p-4">
                      <div className="absolute inset-0 bg-primary/5 mix-blend-overlay z-10 pointer-events-none transition-colors duration-500 group-hover:bg-transparent"></div>
                      <img 
                        src={mediaUrl} 
                        alt="Ilustrasi Layer" 
                        className="w-full h-auto max-h-[500px] object-contain rounded-2xl transition-transform duration-1000 ease-in-out group-hover:scale-[1.01]" 
                      />
                    </div>
                    <div className="w-full px-2 lg:px-6 mt-2">
                      <QuestionText align="center" />
                    </div>
                  </div>
                );
              }

              // Default layout
              return (
                <div className="mb-8 flex flex-col items-start animate-in fade-in duration-300">
                  <img 
                    src={mediaUrl} 
                    alt="Ilustrasi" 
                    className="max-h-[250px] w-auto max-w-full rounded-2xl shadow-lg shadow-surface-container-highest/20 mb-6 border border-outline-variant/10 object-contain" 
                  />
                  <QuestionText />
                </div>
              );
            })()}

            <div className="w-full mt-2">
              {/* Short Text */}
              {q.type === 'text' && (
                <input
                  type="text"
                  value={formData.dynamic_answers?.[q.id] || ''}
                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  onPaste={handlePasteBlock}
                  onDrop={(e) => e.preventDefault()}
                  autoComplete="off"
                  spellCheck="false"
                  className={inputPremiumClass}
                  placeholder="Ketik jawaban Anda..."
                />
              )}

              {/* Long Paragraph (Rich Text Editor) */}
              {q.type === 'textarea' && (
                <RichTextEditor 
                  value={formData.dynamic_answers?.[q.id] || ''}
                  onChange={(val) => handleAnswerChange(q.id, val)}
                  placeholder="Berikan penjelasan detail..."
                  onPasteBlock={handlePasteBlock}
                />
              )}

              {/* Multiple Choice */}
              {q.type === 'multiple_choice' && (
                <div className="space-y-3">
                  {q.options?.map((option: string) => (
                    <label key={option} className={`group flex items-center p-4 rounded-xl cursor-pointer transition-all duration-200 border ${formData.dynamic_answers?.[q.id] === option ? 'bg-primary/5 border-primary/30 ring-1 ring-primary/20' : 'bg-surface-container-low border-outline-variant/60 hover:border-outline-variant'}`}>
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={option}
                        checked={formData.dynamic_answers?.[q.id] === option}
                        onChange={() => handleAnswerChange(q.id, option)}
                        className="w-5 h-5 text-primary border-outline-variant focus:ring-primary/40"
                      />
                      <span className={`ml-4 transition-colors font-medium text-sm select-none ${formData.dynamic_answers?.[q.id] === option ? 'text-primary' : 'text-on-surface'}`}>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Dropdown */}
              {q.type === 'dropdown' && (
                <select 
                  value={formData.dynamic_answers?.[q.id] || ''}
                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  className={`${inputPremiumClass} bg-surface-container-low`}
                >
                  <option value="">Pilih opsi...</option>
                  {q.options?.map((option: string) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              )}

              {/* Checkboxes */}
              {q.type === 'checkbox' && (
                <div className="grid grid-cols-1 gap-3">
                  {q.options?.map((option: string) => (
                    <label 
                      key={option}
                      className={`relative flex items-center p-4 rounded-xl border transition-all cursor-pointer group ${
                        (formData.dynamic_answers?.[q.id] || []).includes(option) 
                        ? 'bg-primary-container border-primary shadow-sm' 
                        : 'border-outline-variant/10 bg-surface-container-low hover:border-outline-variant'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={(formData.dynamic_answers?.[q.id] || []).includes(option)}
                        onChange={() => handleCheckboxChange(q.id, option)}
                        className="rounded w-5 h-5 text-primary focus:ring-primary/40 border-outline-variant/30"
                      />
                      <span className={`ml-3 text-sm font-semibold font-headline select-none ${(formData.dynamic_answers?.[q.id] || []).includes(option) ? 'text-primary' : 'text-on-surface'}`}>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Rating / Linear Scale */}
              {q.type === 'rating' && (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center px-2 select-none">
                     <span className="text-xs font-bold text-outline">Sangat Rendah (1)</span>
                     <span className="text-xs font-bold text-outline">Sangat Tinggi (10)</span>
                  </div>
                  <div className="grid grid-cols-5 md:flex md:gap-2 gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleAnswerChange(q.id, val)}
                        className={`aspect-square md:flex-1 md:aspect-auto md:h-12 flex items-center justify-center rounded-xl text-sm font-black transition-all ${
                          formData.dynamic_answers?.[q.id] === val 
                          ? 'bg-primary text-on-primary shadow-lg scale-110 z-10' 
                          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Date Input */}
              {q.type === 'date' && (
                <div className="relative group">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-primary opacity-50 group-focus-within:opacity-100 transition-opacity">calendar_today</span>
                  <input
                    type="date"
                    value={formData.dynamic_answers?.[q.id] || ''}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    className={`${inputPremiumClass} pl-12`}
                  />
                </div>
              )}

              {/* Time Input */}
              {q.type === 'time' && (
                 <div className="relative group">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-primary opacity-50 group-focus-within:opacity-100 transition-opacity">schedule</span>
                  <input
                    type="time"
                    value={formData.dynamic_answers?.[q.id] || ''}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    className={`${inputPremiumClass} pl-12`}
                  />
                 </div>
              )}

              {/* File Upload */}
              {q.type === 'file' && (
                <div className="space-y-3">
                  <div className="relative">
                    <input
                      type="file"
                      onChange={(e) => handleFileChange(q.id, e.target.files?.[0] || null)}
                      className="hidden"
                      id={`file-${q.id}`}
                    />
                    <label 
                      htmlFor={`file-${q.id}`}
                      className={`w-full flex flex-col items-center justify-center border-2 border-dashed rounded-3xl p-8 cursor-pointer transition-all ${
                        formData.files?.[q.id] 
                        ? 'border-primary bg-primary/5' 
                        : 'border-outline-variant/30 bg-surface-container-low/50 hover:bg-surface-container-low'
                      }`}
                    >
                      <span className="material-symbols-outlined text-4xl text-primary mb-3">upload_file</span>
                      {formData.files?.[q.id] ? (
                        <div className="text-center">
                          <p className="font-bold text-on-surface text-sm">{formData.files[q.id].name}</p>
                          <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1">File Terpilih</p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <p className="font-bold text-on-surface text-sm">Klik untuk Browse atau Drop File</p>
                          <p className="text-[10px] text-outline font-bold uppercase tracking-widest mt-1">Max capacity 5MB</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-20 bg-surface-container-low/50 rounded-[2.5rem] border-2 border-dashed border-outline-variant/30">
            <div className="w-16 h-16 bg-surface-container rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-4xl text-outline-variant">description</span>
            </div>
            <h4 className="font-headline font-bold text-on-surface">Data Kualifikasi Tambahan</h4>
            <p className="text-on-surface-variant text-sm mt-1">Tidak ada pertanyaan khusus untuk saat ini.</p>
          </div>
        )}
      </div>

      {/* Internal Footer specifically for Step 3, positioned fixed like the parent */}
      <footer className="step3-footer fixed bottom-0 left-0 w-full z-50 glass-card border-t border-outline-variant/30 px-6 py-6 sm:py-8 shadow-[0_-4px_20px_rgba(0,90,194,0.05)] text-left">
        <div className="max-w-3xl mx-auto w-full flex items-center justify-between gap-6">
          <button
            onClick={handlePrevQ}
            className="flex items-center gap-2 font-semibold px-4 py-2 transition-all text-on-surface-variant hover:text-primary"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>
          
          <div className="flex-grow sm:flex-grow-0 flex items-center gap-4 w-full sm:w-auto">
            <button
              onClick={handleNextQ}
              className="flex-1 sm:flex-none signature-texture-cta font-bold py-4 px-12 rounded-2xl shadow-lg hover:shadow-primary/20 transition-all active:scale-[0.98] flex items-center justify-center gap-3 relative overflow-hidden group"
            >
              <div className="absolute inset-0 border-t border-white/10 rounded-2xl pointer-events-none"></div>
              <span className="font-headline text-lg tracking-tight">Selanjutnya</span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
