'use client';

import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { toast } from 'sonner';
import clsx from 'clsx';
import Sheet from '@/components/ui/Sheet';
import Button from '@/components/ui/Button';
import StepFooter from './StepFooter';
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
        class: 'w-full min-h-[140px] bg-transparent p-4 outline-none type-body text-on-surface prose max-w-none prose-p:my-1 prose-li:my-0 focus:ring-0',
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
    <div className="rich-text-editor-container overflow-hidden rounded-xl border border-outline-variant/60 bg-white transition-all duration-300 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
      <div className="flex flex-wrap items-center gap-1 border-b border-outline-variant/40 p-1.5">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={`flex h-10 w-10 items-center justify-center rounded-lg hover:bg-primary/5 transition-colors ${editor.isActive('bold') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Bold">
          <span className="material-symbols-outlined text-[18px]">format_bold</span>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={`flex h-10 w-10 items-center justify-center rounded-lg hover:bg-primary/5 transition-colors ${editor.isActive('italic') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Italic">
          <span className="material-symbols-outlined text-[18px]">format_italic</span>
        </button>
        <div className="w-px h-4 bg-outline-variant/30 mx-1"></div>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={`flex h-10 w-10 items-center justify-center rounded-lg hover:bg-primary/5 transition-colors ${editor.isActive('bulletList') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Bullet List">
          <span className="material-symbols-outlined text-[18px]">format_list_bulleted</span>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`flex h-10 w-10 items-center justify-center rounded-lg hover:bg-primary/5 transition-colors ${editor.isActive('orderedList') ? 'text-primary bg-primary/10' : 'text-on-surface-variant'}`} title="Numbered List">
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

export default function Step3({ formData, updateFormData, campaign, nextStep, prevStep }: Step3Props) {
  const [cheatWarnings, setCheatWarnings] = useState(formData.integrity_warnings || 0);
  // Ref, bukan state: listener visibilitychange terdaftar sekali, jadi state di dalamnya
  // basi — dulu hitungan tak pernah naik lebih dari +1 per kunjungan ke tahap ini.
  const warningsRef = useRef<number>(formData.integrity_warnings || 0);
  // Membuka pemilih file/kamera di HP menyembunyikan halaman → jangan dihitung curang.
  const filePickerOpen = useRef(false);
  const [direction, setDirection] = useState(1);
  const [qError, setQError] = useState(false);
  const shake = useAnimationControls();
  const [showCheatModal, setShowCheatModal] = useState(false);
  const [cheatReason, setCheatReason] = useState("");
  
  const dynamicQuestions = campaign?.questions || [];

  // --- ANTI-CHEAT ENGINE ---
  const recordCheating = (reason: string) => {
    setCheatReason(reason);
    setShowCheatModal(true);
    warningsRef.current += 1;
    setCheatWarnings(warningsRef.current);
    updateFormData({ integrity_warnings: warningsRef.current });
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (filePickerOpen.current) return;
        recordCheating("Sistem mendeteksi Anda meninggalkan halaman (pindah tab/aplikasi).");
      } else {
        filePickerOpen.current = false;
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
    filePickerOpen.current = false;
    if (file && file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 5 MB.');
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
  const isAnswered = (qq: Question) => {
    const a = qq.type === 'file' ? formData.files?.[qq.id] : formData.dynamic_answers?.[qq.id];
    return !!a && !(Array.isArray(a) && a.length === 0);
  };
  // Kembali ke tahap ini → lanjut dari pertanyaan pertama yang belum dijawab (dulu selalu dari awal).
  const [currentQIndex, setCurrentQIndex] = useState(() => {
    const firstOpen = visibleQuestions.findIndex((qq: Question) => !isAnswered(qq));
    return firstOpen === -1 ? Math.max(visibleQuestions.length - 1, 0) : firstOpen;
  });
  const q = visibleQuestions[currentQIndex];

  const handleNextQ = () => {
    // Basic validation for current question
    const isFile = q.type === 'file';
    const answer = isFile ? formData.files?.[q.id] : formData.dynamic_answers?.[q.id];
    
    if (!answer || (Array.isArray(answer) && answer.length === 0)) {
      setQError(true);
      shake.start({ x: [0, -12, 12, -8, 8, -4, 0], transition: { duration: 0.45 } });
      return;
    }
    setQError(false);

    if (currentQIndex < visibleQuestions.length - 1) {
      setDirection(1);
      setCurrentQIndex(currentQIndex + 1);
    } else {
      if (nextStep) nextStep();
    }
  };

  const handlePrevQ = () => {
    setQError(false);
    if (currentQIndex > 0) {
      setDirection(-1);
      setCurrentQIndex(currentQIndex - 1);
    } else {
      if (prevStep) prevStep();
    }
  };

  // Input putih bergaris tipis (dulu fill abu + border tebal).
  const inputPremiumClass = "w-full min-h-12 rounded-xl border border-outline-variant/60 bg-white p-4 type-body font-medium text-on-surface outline-none transition-all duration-300 focus:border-primary focus:ring-4 focus:ring-primary/10";
  const answerDone = q ? isAnswered(q) : false;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5" onContextMenu={handleContextMenuBlock}>
      {/* Peringatan integritas */}
      <Sheet
        open={showCheatModal}
        onClose={() => setShowCheatModal(false)}
        size="sm"
        title={
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-error/10 text-error"><span className="material-symbols-outlined">warning</span></span>
            Peringatan integritas
          </span>
        }
        footer={<Button variant="danger" className="flex-1" onClick={() => setShowCheatModal(false)}>Saya mengerti</Button>}
      >
        <p className="type-body text-on-surface-variant">{cheatReason}</p>
        <p className="mt-3 type-meta font-semibold text-error">Tercatat {cheatWarnings} peringatan.</p>
      </Sheet>

      {/* Progres pertanyaan */}
      {visibleQuestions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="type-meta font-semibold text-on-surface-variant">
              Pertanyaan <span className="font-bold tabular-nums text-on-surface">{currentQIndex + 1}</span> dari {visibleQuestions.length}
            </p>
            {cheatWarnings > 0 && (
              <span className="flex items-center gap-1 rounded-full px-2.5 py-0.5 type-meta font-bold text-error ring-1 ring-inset ring-error/30">
                <span className="material-symbols-outlined text-[16px]">shield</span>
                {cheatWarnings} peringatan
              </span>
            )}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-primary/10">
            <motion.div className="h-full origin-left rounded-full bg-primary" animate={{ scaleX: (currentQIndex + 1) / visibleQuestions.length }} transition={{ type: 'spring', stiffness: 200, damping: 26 }} />
          </div>
        </div>
      )}

      <AnimatePresence mode="wait" initial={false} custom={direction}>
        {visibleQuestions.length > 0 && q ? (
          <motion.div
            key={q.id}
            custom={direction}
            initial={{ opacity: 0, x: direction * 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -48 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          >
          <motion.div animate={shake} id={`q-container-${q.id}`} className={clsx('rounded-2xl bg-white p-5 shadow-float sm:p-8', qError && 'ring-2 ring-error/50')}>
            {/* Dynamic Layout Header based on layout_type */}
            {(() => {
              const mediaUrl = q.media_path ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/storage/${q.media_path}` : null;
              
              const QuestionText = ({ align = 'left' }: { align?: 'left' | 'center' }) => (
                <div className={`w-full ${align === 'center' ? 'text-center' : ''}`}>
                  {q.parent_id && (
                    <span className="mb-2 inline-block rounded-full px-2.5 py-0.5 type-meta font-bold text-primary ring-1 ring-inset ring-primary/25">Pertanyaan lanjutan</span>
                  )}
                  <h3 className="type-title select-none text-on-surface">{q.question}</h3>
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
                    <div className="lg:col-span-6 flex items-center justify-center p-4 rounded-2xl border border-outline-variant/40 group overflow-hidden">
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
                    <div className="w-full relative rounded-3xl overflow-hidden shadow-2xl shadow-primary/5 border border-outline-variant/20 group flex items-center justify-center p-2 md:p-4">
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
                    <label key={option} className={`group flex min-h-14 items-center px-4 rounded-xl cursor-pointer transition-all duration-200 active:scale-[0.99] ${formData.dynamic_answers?.[q.id] === option ? 'bg-primary/[0.06] ring-2 ring-inset ring-primary' : 'bg-white ring-1 ring-inset ring-outline-variant/60 hover:ring-primary/50'}`}>
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={option}
                        checked={formData.dynamic_answers?.[q.id] === option}
                        onChange={() => handleAnswerChange(q.id, option)}
                        className="w-5 h-5 text-primary border-outline-variant focus:ring-primary/40"
                      />
                      <span className={`ml-4 transition-colors font-semibold type-body select-none ${formData.dynamic_answers?.[q.id] === option ? 'text-primary' : 'text-on-surface'}`}>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Dropdown */}
              {q.type === 'dropdown' && (
                <select 
                  value={formData.dynamic_answers?.[q.id] || ''}
                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  className={inputPremiumClass}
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
                      className={`relative flex min-h-14 items-center px-4 rounded-xl transition-all cursor-pointer group active:scale-[0.99] ${
                        (formData.dynamic_answers?.[q.id] || []).includes(option) 
                        ? 'bg-primary/[0.06] ring-2 ring-inset ring-primary' 
                        : 'bg-white ring-1 ring-inset ring-outline-variant/60 hover:ring-primary/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={(formData.dynamic_answers?.[q.id] || []).includes(option)}
                        onChange={() => handleCheckboxChange(q.id, option)}
                        className="rounded w-5 h-5 text-primary focus:ring-primary/40 border-outline-variant/30"
                      />
                      <span className={`ml-3 type-body font-semibold select-none ${(formData.dynamic_answers?.[q.id] || []).includes(option) ? 'text-primary' : 'text-on-surface'}`}>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Rating / Linear Scale */}
              {q.type === 'rating' && (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center px-2 select-none">
                     <span className="type-meta font-semibold text-on-surface-variant">1 · sangat rendah</span>
                     <span className="type-meta font-semibold text-on-surface-variant">10 · sangat tinggi</span>
                  </div>
                  <div className="grid grid-cols-5 md:flex md:gap-2 gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleAnswerChange(q.id, val)}
                        className={`min-h-12 md:flex-1 flex items-center justify-center rounded-xl type-heading transition-all ${
                          formData.dynamic_answers?.[q.id] === val 
                          ? 'bg-primary text-on-primary shadow-lg shadow-primary/30 scale-110 z-10' 
                          : 'bg-white text-on-surface ring-1 ring-inset ring-outline-variant/60 hover:ring-primary/50'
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
                      onClick={() => { filePickerOpen.current = true; }}
                      onChange={(e) => handleFileChange(q.id, e.target.files?.[0] || null)}
                      className="hidden"
                      id={`file-${q.id}`}
                    />
                    <label 
                      htmlFor={`file-${q.id}`}
                      className={`w-full flex flex-col items-center justify-center border-2 border-dashed rounded-3xl p-8 cursor-pointer transition-all ${
                        formData.files?.[q.id] 
                        ? 'border-primary bg-primary/5' 
                        : 'border-outline-variant/70 bg-white hover:border-primary/50'
                      }`}
                    >
                      <span className="material-symbols-outlined text-4xl text-primary mb-3">upload_file</span>
                      {formData.files?.[q.id] ? (
                        <div className="text-center">
                          <p className="type-body font-bold text-on-surface">{formData.files[q.id].name}</p>
                          <p className="mt-1 type-meta font-semibold text-success">File terpilih — ketuk untuk ganti</p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <p className="type-body font-bold text-on-surface">Ketuk untuk memilih file</p>
                          <p className="mt-1 type-meta text-on-surface-variant">Maksimal 5 MB</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              )}
            </div>
            <AnimatePresence>
              {qError && !answerDone && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="field-error mt-3">
                  Jawab pertanyaan ini dulu sebelum lanjut.
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl bg-white px-6 py-14 text-center shadow-float">
            <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/8 text-primary">
              <span className="material-symbols-outlined text-[32px]">task_alt</span>
            </span>
            <h4 className="type-title text-on-surface">Tidak ada pertanyaan tambahan</h4>
            <p className="mt-1 type-body text-on-surface-variant">Lowongan ini tidak memerlukan kuesioner. Lanjutkan ke tahap review.</p>
          </motion.div>
        )}
      </AnimatePresence>

      <StepFooter
        onBack={handlePrevQ}
        onNext={visibleQuestions.length > 0 && q ? handleNextQ : () => nextStep?.()}
        backLabel={currentQIndex > 0 ? 'Sebelumnya' : 'Kembali'}
        nextLabel={currentQIndex < visibleQuestions.length - 1 ? 'Selanjutnya' : 'Lanjut ke review'}
      />
    </div>
  );
}
