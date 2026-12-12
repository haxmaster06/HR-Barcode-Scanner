import { useState, useEffect, useCallback } from 'react';
import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import clsx from 'clsx';
import ImageCropModal from './ImageCropModal';

interface Step2Props {
  formData: any;
  updateFormData: (data: any) => void;
  campaign?: any;
  errors?: Record<string, string>;
}

export default function Step2({ formData, updateFormData, campaign, errors = {} }: Step2Props) {
  const [previews, setPreviews] = useState<{ [key: string]: string }>({});
  const [cropModal, setCropModal] = useState<{ field: string; src: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    updateFormData({ [e.target.name]: e.target.value });
  };

  /** Opens crop modal after file selection with validation */
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fieldLabel = fieldName === 'photo_ktp' ? 'Foto KTP' : 'Foto Diri';

    // Validate type is image (jpeg, png, webp)
    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    const isImage = file.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(fileExt);
    if (!isImage) {
      toast.error(`${fieldLabel} harus berupa gambar`, { description: `"${file.name}" bukan JPG, PNG, atau WEBP.` });
      e.target.value = '';
      return;
    }

    // Validate size (max 10MB, matching backend max:10240)
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      toast.error(`${fieldLabel} terlalu besar`, { description: `"${file.name}" melebihi 10 MB. Coba foto ulang dengan resolusi lebih kecil.` });
      e.target.value = '';
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setCropModal({ field: fieldName, src: objectUrl });

    // Reset input so user can re-select same file if needed
    e.target.value = '';
  };

  /** Called when crop is confirmed */
  const handleCropComplete = (croppedFile: File) => {
    const field = cropModal!.field;
    updateFormData({ [field]: croppedFile });

    // Revoke old preview if any
    if (previews[field]) URL.revokeObjectURL(previews[field]);

    const newPreviewUrl = URL.createObjectURL(croppedFile);
    setPreviews(prev => ({ ...prev, [field]: newPreviewUrl }));
    setCropModal(null);
  };

  /** Called when crop is cancelled */
  const handleCropCancel = () => {
    if (cropModal?.src) URL.revokeObjectURL(cropModal.src);
    setCropModal(null);
  };

  /** Re-open crop modal for already uploaded photo (edit mode) */
  const handleEditPhoto = (fieldName: string) => {
    const file = formData[fieldName];
    if (file && file instanceof File) {
      const objectUrl = URL.createObjectURL(file);
      setCropModal({ field: fieldName, src: objectUrl });
    }
  };

  const validateFile = (file: File, fieldLabel: string): boolean => {
    const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];
    const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const maxSizeBytes = 20 * 1024 * 1024; // 20 MB

    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    const fileMime = file.type?.toLowerCase() || '';

    const isTypeValid = allowedExtensions.includes(fileExt) || allowedMimeTypes.includes(fileMime);
    const isSizeValid = file.size <= maxSizeBytes;

    if (!isTypeValid) {
      toast.error(`Format ${fieldLabel} tidak didukung`, { description: `"${file.name}" — gunakan PDF, JPG, PNG, atau WEBP.` });
      return false;
    }

    if (!isSizeValid) {
      toast.error(`${fieldLabel} terlalu besar`, { description: `"${file.name}" melebihi 20 MB.` });
      return false;
    }

    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string, fieldLabel: string) => {
    const file = e.target.files?.[0];
    if (file) {
      if (validateFile(file, fieldLabel)) {
        updateFormData({ [fieldName]: file });
      } else {
        e.target.value = ''; // Reset input
      }
    }
  };

  useEffect(() => {
    // Generate previews for existing image files
    ['photo_ktp', 'photo_self'].forEach(field => {
      const file = formData[field];
      if (file && file instanceof File && file.type.startsWith('image/')) {
        setPreviews(prev => ({ ...prev, [field]: URL.createObjectURL(file) }));
      }
    });
    return () => {
      Object.values(previews).forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

  const [educationOptions, setEducationOptions] = useState<{ value: number; label: string }[]>([]);
  const [eduState, setEduState] = useState<'loading' | 'ready' | 'error'>('loading');

  // Jenjang dari master data. Dulu gagal diam-diam → grid kosong & kandidat buntu.
  const fetchEdu = useCallback(async () => {
    setEduState('loading');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/master/education-levels?per_page=100&is_active=1`);
      const json = await res.json();
      if (json.status !== 'success') throw new Error();
      setEducationOptions(json.data.data.map((item: { id: number; name: string }) => ({ value: item.id, label: item.name })));
      setEduState('ready');
    } catch (err) {
      console.error('Failed to fetch education levels:', err);
      setEduState('error');
    }
  }, []);

  useEffect(() => {
    fetchEdu();
  }, [fetchEdu]);

  useEffect(() => {
    // Auto-sync education name if level_id exists but education text is missing (e.g. from draft)
    if (formData.education_level_id && !formData.education && educationOptions.length > 0) {
      const selected = educationOptions.find((opt: any) => String(opt.value) === String(formData.education_level_id));
      if (selected) {
        updateFormData({ education: selected.label });
      }
    }
  }, [formData.education_level_id, educationOptions]);

  const experienceOptions = [
    { value: 'fresh-graduate', label: 'Fresh graduate', sub: 'Belum pernah bekerja' },
    { value: '0-2', label: '0–2 tahun', sub: 'Awal karier' },
    { value: '3-5', label: '3–5 tahun', sub: 'Menengah' },
    { value: '6-10', label: '6–10 tahun', sub: 'Senior' },
    { value: '11-15', label: '11–15 tahun', sub: 'Ahli' },
    { value: '15+', label: 'Lebih dari 15 tahun', sub: 'Veteran' },
  ];

  const docs = [
    { field: 'document_cv', label: 'CV / Resume', icon: 'description' },
    { field: 'document_ijazah', label: 'Ijazah terakhir', icon: 'school' },
    { field: 'document_transcript', label: 'Transkrip nilai', icon: 'receipt_long' },
    { field: 'document_portfolio', label: 'File portofolio', icon: 'folder_special' },
  ];
  const certs: File[] = Array.isArray(formData.document_sertifikat) ? formData.document_sertifikat : formData.document_sertifikat ? [formData.document_sertifikat] : [];
  const docCount = docs.filter((d) => formData[d.field]).length + certs.length;
  const docError = [...docs.map((d) => d.field), 'document_sertifikat'].some((f) => errors[f]);

  const photoTile = (field: 'photo_self' | 'photo_ktp', label: string, icon: string, hint: string, tall: boolean) => (
    <div id={`group_${field}`}>
      <div
        className={clsx(
          'relative overflow-hidden rounded-2xl border-2 border-dashed bg-white transition-colors',
          tall ? 'h-64 sm:h-72' : 'h-48',
          errors[field] ? 'border-error' : previews[field] ? 'border-transparent' : 'border-outline-variant/70 hover:border-primary/50',
        )}
      >
        {previews[field] ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- blob URL lokal */}
            <img src={previews[field]} alt={`Pratinjau ${label}`} className="h-full w-full object-cover" />
            <span className="absolute left-2 top-2 rounded-full bg-success px-2.5 py-1 type-meta font-bold text-white shadow-md">
              <span className="material-symbols-outlined mr-0.5 align-[-3px] text-[15px]">check</span>{label}
            </span>
            {/* Aksi selalu terlihat (dulu hover-only → tak bisa dipakai di HP) */}
            <div className="absolute inset-x-2 bottom-2 flex gap-2">
              <button type="button" onClick={() => handleEditPhoto(field)} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/95 type-meta font-bold text-on-surface shadow-md backdrop-blur active:scale-95">
                <span className="material-symbols-outlined text-[18px]">crop</span>Atur
              </button>
              <label className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/95 type-meta font-bold text-on-surface shadow-md backdrop-blur active:scale-95">
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePhotoSelect(e, field)} className="hidden" />
                <span className="material-symbols-outlined text-[18px]">photo_camera</span>Ganti
              </label>
            </div>
          </>
        ) : (
          <label className="flex h-full cursor-pointer flex-col items-center justify-center gap-2 p-4 text-center">
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePhotoSelect(e, field)} className="hidden" />
            <motion.span whileTap={{ scale: 0.9 }} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <span className="material-symbols-outlined text-3xl">{icon}</span>
            </motion.span>
            <span className="type-heading text-on-surface">{label}</span>
            <span className="type-meta text-on-surface-variant">{hint}</span>
            <span className="mt-1 rounded-full bg-primary px-4 py-2 type-meta font-bold text-on-primary shadow-md shadow-primary/25">Ambil / pilih foto</span>
          </label>
        )}
      </div>
      {errors[field] && <p className="field-error">{errors[field]}</p>}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      {cropModal && (
        <ImageCropModal
          imageSrc={cropModal.src}
          onComplete={handleCropComplete}
          onCancel={handleCropCancel}
          aspect={cropModal.field === 'photo_self' ? 3 / 4 : 16 / 10}
          title={cropModal.field === 'photo_self' ? 'Atur foto diri' : 'Atur foto KTP'}
        />
      )}

      {/* 1. Pendidikan & pengalaman */}
      <section className="space-y-5 rounded-2xl bg-white p-5 shadow-float sm:p-6">
        <h2 className="type-title text-on-surface">Pendidikan & pengalaman</h2>

        <div id="group_education">
          <span className="field-label">Pendidikan terakhir</span>
          {eduState === 'loading' ? (
            <div className="grid grid-cols-3 gap-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="hbm-skeleton h-12 rounded-xl" />)}</div>
          ) : eduState === 'error' ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-error/30 px-4 py-3">
              <p className="type-meta font-semibold text-error">Pilihan jenjang gagal dimuat.</p>
              <button type="button" onClick={fetchEdu} className="min-h-11 shrink-0 rounded-xl px-3 type-meta font-bold text-primary ring-1 ring-inset ring-primary/30">Coba lagi</button>
            </div>
          ) : educationOptions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-outline-variant/60 px-4 py-3 type-meta text-on-surface-variant">Belum ada pilihan jenjang. Hubungi HR.</p>
          ) : (
            <div role="radiogroup" aria-label="Pendidikan terakhir" className={clsx('grid grid-cols-3 gap-2', errors.education && 'rounded-xl ring-2 ring-error/40 ring-offset-2')}>
              {educationOptions.map((opt) => {
                const on = formData.education_level_id === opt.value;
                return (
                  <motion.button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => updateFormData({ education_level_id: opt.value, education: opt.label })}
                    className={clsx(
                      'min-h-12 rounded-xl px-2 type-body font-bold transition-colors',
                      on ? 'bg-primary text-on-primary shadow-md shadow-primary/25' : 'bg-white text-on-surface ring-1 ring-inset ring-outline-variant/60 hover:ring-primary/50',
                    )}
                  >
                    {opt.label}
                  </motion.button>
                );
              })}
            </div>
          )}
          {errors.education && <p className="field-error">{errors.education}</p>}
        </div>

        <div>
          <label className="field-label" htmlFor="graduation_major">Jurusan & institusi</label>
          <div className={clsx('field', errors.graduation_major && 'field--error')} id="group_graduation_major">
            <span className="field-icon material-symbols-outlined">account_balance</span>
            <input type="text" id="graduation_major" name="graduation_major" value={formData.graduation_major || ''} onChange={handleChange}
              placeholder="mis. Akuntansi — Universitas Jenderal Soedirman" className="field-input" required />
          </div>
          {errors.graduation_major && <p className="field-error">{errors.graduation_major}</p>}
        </div>

        <div id="group_experience_years">
          <span className="field-label">Total pengalaman kerja</span>
          <div role="radiogroup" aria-label="Total pengalaman kerja" className={clsx('grid grid-cols-2 gap-2', errors.experience_years && 'rounded-xl ring-2 ring-error/40 ring-offset-2')}>
            {experienceOptions.map((opt) => {
              const on = formData.experience_years === opt.value;
              return (
                <motion.button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => updateFormData({ experience_years: opt.value })}
                  className={clsx(
                    'flex min-h-14 flex-col items-start justify-center rounded-xl px-3.5 text-left transition-colors',
                    on ? 'bg-primary text-on-primary shadow-md shadow-primary/25' : 'bg-white ring-1 ring-inset ring-outline-variant/60 hover:ring-primary/50',
                  )}
                >
                  <span className={clsx('type-body font-bold', on ? 'text-on-primary' : 'text-on-surface')}>{opt.label}</span>
                  <span className={clsx('type-meta', on ? 'text-on-primary/80' : 'text-on-surface-variant')}>{opt.sub}</span>
                </motion.button>
              );
            })}
          </div>
          {errors.experience_years && <p className="field-error">{errors.experience_years}</p>}
        </div>

        <AnimatePresence initial={false}>
          {formData.experience_years && formData.experience_years !== 'fresh-graduate' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <label className="field-label" htmlFor="current_job_title">Jabatan terakhir / saat ini <span className="font-normal text-outline">(opsional)</span></label>
              <div className="field">
                <span className="field-icon material-symbols-outlined">badge</span>
                <input type="text" id="current_job_title" name="current_job_title" value={formData.current_job_title || ''} onChange={handleChange}
                  placeholder="mis. Staff Administrasi" className="field-input" autoComplete="organization-title" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 2. Foto wajib */}
      <section className="space-y-4 rounded-2xl bg-white p-5 shadow-float sm:p-6">
        <div>
          <h2 className="type-title text-on-surface">Foto <span className="type-meta font-bold text-error">wajib</span></h2>
          <p className="type-meta text-on-surface-variant">Pastikan KTP terbaca jelas & tidak buram. Foto diri sebaiknya berlatar polos.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-5">
          <div className="sm:col-span-2">{photoTile('photo_self', 'Foto diri', 'face', 'Pasfoto tegak · maks. 10 MB', true)}</div>
          <div className="sm:col-span-3">{photoTile('photo_ktp', 'Foto KTP', 'badge', 'Posisi mendatar · maks. 10 MB', false)}</div>
        </div>
      </section>

      {/* 3. Dokumen opsional — bisa dilipat agar form tidak terasa panjang di HP */}
      <Disclosure as="section" defaultOpen={docCount > 0 || docError} className="rounded-2xl bg-white shadow-float">
        {({ open }) => (
          <>
            <DisclosureButton className="flex w-full items-center gap-3 p-5 text-left sm:p-6">
              <span className="min-w-0 flex-1">
                <span className="block type-title text-on-surface">Dokumen tambahan <span className="type-meta font-semibold text-outline">opsional</span></span>
                <span className="block type-meta text-on-surface-variant">
                  {docCount > 0 ? `${docCount} file terlampir` : 'CV, ijazah, sertifikat — memperkuat peluang Anda'}
                </span>
              </span>
              <motion.span animate={{ rotate: open ? 180 : 0 }} className="material-symbols-outlined text-on-surface-variant">expand_more</motion.span>
            </DisclosureButton>
            <AnimatePresence initial={false}>
              {open && (
                <DisclosurePanel static as={motion.div} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <ul className="divide-y divide-outline-variant/25 border-t border-outline-variant/30 px-5 sm:px-6">
                    {docs.map((d) => {
                      const file: File | undefined = formData[d.field];
                      return (
                        <li key={d.field} className="py-1">
                          <div className="flex min-h-16 items-center gap-3">
                            <span className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', file ? 'bg-success/10 text-success' : 'bg-primary/8 text-primary')}>
                              <span className="material-symbols-outlined text-[22px]">{file ? 'check_circle' : d.icon}</span>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block type-body font-semibold text-on-surface">{d.label}</span>
                              <span className="block truncate type-meta text-on-surface-variant">{file?.name || 'PDF, JPG, PNG, WEBP · maks. 20 MB'}</span>
                            </span>
                            {file && (
                              <button type="button" onClick={() => updateFormData({ [d.field]: null })} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:text-error" aria-label={`Hapus ${d.label}`}>
                                <span className="material-symbols-outlined text-[20px]">close</span>
                              </button>
                            )}
                            <label className="flex min-h-11 cursor-pointer items-center rounded-xl px-3 type-meta font-bold text-primary ring-1 ring-inset ring-primary/30 active:scale-95">
                              <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(e) => handleFileChange(e, d.field, d.label)} className="hidden" />
                              {file ? 'Ganti' : 'Pilih'}
                            </label>
                          </div>
                          {errors[d.field] && <p className="field-error">{errors[d.field]}</p>}
                        </li>
                      );
                    })}
                    <li className="py-1">
                      <div className="flex min-h-16 items-center gap-3">
                        <span className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', certs.length ? 'bg-success/10 text-success' : 'bg-primary/8 text-primary')}>
                          <span className="material-symbols-outlined text-[22px]">{certs.length ? 'check_circle' : 'workspace_premium'}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block type-body font-semibold text-on-surface">Sertifikat pendukung</span>
                          <span className="block type-meta text-on-surface-variant">{certs.length ? `${certs.length} file` : 'Boleh lebih dari satu'}</span>
                        </span>
                        <label className="flex min-h-11 cursor-pointer items-center rounded-xl px-3 type-meta font-bold text-primary ring-1 ring-inset ring-primary/30 active:scale-95">
                          <input
                            type="file"
                            accept=".pdf,image/jpeg,image/png,image/webp"
                            multiple
                            onChange={(e) => {
                              const valid = Array.from(e.target.files || []).filter((f) => validateFile(f, 'Sertifikat pendukung'));
                              if (valid.length > 0) updateFormData({ document_sertifikat: [...certs, ...valid] });
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                          Tambah
                        </label>
                      </div>
                      {errors.document_sertifikat && <p className="field-error">{errors.document_sertifikat}</p>}
                      <AnimatePresence initial={false}>
                        {certs.map((file, idx) => (
                          <motion.div
                            key={`${file.name}-${idx}`}
                            layout
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 12 }}
                            className="flex items-center gap-2 py-1 pl-13"
                          >
                            <span className="material-symbols-outlined text-[18px] text-primary">attachment</span>
                            <span className="min-w-0 flex-1 truncate type-meta text-on-surface">{file.name}</span>
                            <span className="type-meta tabular-nums text-outline">{(file.size / 1024).toFixed(0)} KB</span>
                            <button
                              type="button"
                              onClick={() => updateFormData({ document_sertifikat: certs.filter((_, i) => i !== idx) })}
                              className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant hover:text-error"
                              aria-label={`Hapus ${file.name}`}
                            >
                              <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </li>
                  </ul>
                  <div className="h-3" />
                </DisclosurePanel>
              )}
            </AnimatePresence>
          </>
        )}
      </Disclosure>
    </div>
  );
}
