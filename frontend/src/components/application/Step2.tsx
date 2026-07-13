import { useState, useEffect } from 'react';
import ImageCropModal from './ImageCropModal';
import Swal from 'sweetalert2';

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
      Swal.fire({
        icon: 'error',
        title: 'Format Gambar Tidak Sesuai',
        html: `File <strong>${file.name}</strong> harus berupa gambar.<br><br>Format yang diperbolehkan hanya: <strong>JPG, JPEG, PNG, WEBP</strong>.`,
        confirmButtonColor: '#005AC2',
        confirmButtonText: 'Mengerti'
      });
      e.target.value = '';
      return;
    }

    // Validate size (max 10MB, matching backend max:10240)
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      Swal.fire({
        icon: 'error',
        title: 'Ukuran Gambar Terlalu Besar',
        html: `Gambar <strong>${file.name}</strong> melebihi batas ukuran.<br><br>Ukuran maksimal yang diperbolehkan adalah <strong>10 MB</strong>.`,
        confirmButtonColor: '#005AC2',
        confirmButtonText: 'Mengerti'
      });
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
      Swal.fire({
        icon: 'error',
        title: 'Format File Tidak Sesuai',
        html: `File <strong>${file.name}</strong> tidak dapat diunggah.<br><br>Format yang diperbolehkan untuk <strong>${fieldLabel}</strong> hanya: <strong>PDF, JPG, JPEG, PNG, WEBP</strong>.`,
        confirmButtonColor: '#005AC2',
        confirmButtonText: 'Mengerti'
      });
      return false;
    }

    if (!isSizeValid) {
      Swal.fire({
        icon: 'error',
        title: 'Ukuran File Terlalu Besar',
        html: `File <strong>${file.name}</strong> melebihi batas ukuran.<br><br>Ukuran maksimal yang diperbolehkan adalah <strong>20 MB</strong>.`,
        confirmButtonColor: '#005AC2',
        confirmButtonText: 'Mengerti'
      });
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

  const [educationOptions, setEducationOptions] = useState<any[]>([]);

  useEffect(() => {
    const fetchEdu = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/master/education-levels?per_page=100`);
        const json = await res.json();
        if (json.status === 'success') {
          // Map to standard format for selection
          const mapped = json.data.data.map((item: any) => ({
            value: item.id,
            label: item.name,
            icon: item.level >= 3 ? 'workspace_premium' : 'school'
          }));
          setEducationOptions(mapped);
        }
      } catch (err) {
        console.error('Failed to fetch education levels:', err);
      }
    };
    fetchEdu();
  }, []);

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
    { value: 'fresh-graduate', label: 'Fresh Graduate', sub: 'Belum ada pengalaman' },
    { value: '0-2', label: '0 – 2 tahun', sub: 'Entry level' },
    { value: '3-5', label: '3 – 5 tahun', sub: 'Mid level' },
    { value: '6-10', label: '6 – 10 tahun', sub: 'Senior level' },
    { value: '11-15', label: '11 – 15 tahun', sub: 'Expert' },
    { value: '15+', label: '15+ tahun', sub: 'Veteran' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full max-w-2xl mx-auto">
      {/* Crop Modal */}
      {cropModal && (
        <ImageCropModal
          imageSrc={cropModal.src}
          onComplete={handleCropComplete}
          onCancel={handleCropCancel}
          aspect={cropModal.field === 'photo_self' ? 3 / 4 : 16 / 10}
          title={cropModal.field === 'photo_self' ? 'Atur Foto Diri' : 'Atur Foto KTP'}
        />
      )}

      <div className="text-center mb-8">
        <h2 className="text-2xl font-headline font-bold text-on-surface mb-2">Latar Belakang Profesional</h2>
        <p className="text-on-surface-variant text-sm">Sistem kami menggunakan data ini untuk mencocokkan kualifikasi Anda secara cerdas.</p>
      </div>

      <div className="space-y-8">
        {/* Education Level - Card Selection */}
        <div id="group_education">
          <label className="block text-sm font-semibold text-on-surface-variant mb-3 ml-1">Pendidikan Terakhir</label>
          <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2 p-1 rounded-2xl border ${errors.education ? 'border-error ring-1 ring-error/20' : 'border-outline-variant/60'}`}>
            {educationOptions.map((opt: any) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateFormData({ 
                  education_level_id: opt.value,
                  education: opt.label
                })}
                className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200 text-center ${
                  formData.education_level_id === opt.value
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm'
                    : 'border-outline-variant/10 bg-surface-container-low hover:border-outline-variant/30 hover:bg-surface-container-high/50'
                }`}
              >
                <span className={`material-symbols-outlined text-xl ${formData.education_level_id === opt.value ? 'text-primary' : 'text-outline-variant/60'}`}>{opt.icon}</span>
                <span className={`text-xs font-bold ${formData.education_level_id === opt.value ? 'text-primary' : 'text-on-surface'}`}>{opt.label}</span>
              </button>
            ))}
          </div>
          {errors.education && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.education}</p>}
        </div>

        {/* Graduation Major */}
        <div className="group">
          <label className="block text-[13px] font-semibold text-on-surface mb-1.5 ml-0.5" htmlFor="graduation_major">
            Lulusan (Jurusan & Institusi)
          </label>
          <div className={`group relative bg-surface-container-lowest rounded-xl transition-all duration-300 hover:border-outline-variant/70 focus-within:ring-4 focus-within:ring-primary/15 focus-within:shadow-lg focus-within:shadow-primary/5 focus-within:border-primary focus-within:bg-surface-container-lowest overflow-hidden border ${errors.graduation_major ? 'border-error ring-1 ring-error/20' : 'border-outline-variant/60'}`} id="group_graduation_major">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50 group-focus-within:text-primary transition-colors">
              <span className="material-symbols-outlined">school</span>
            </div>
            <input
              type="text"
              id="graduation_major"
              name="graduation_major"
              value={formData.graduation_major || ''}
              onChange={handleChange}
              placeholder="Contoh: Teknik Mesin - Universitas Gadjah Mada"
              className="w-full bg-transparent border-none py-3 pl-11 pr-4 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-[15px]"
              required
            />
          </div>
          {errors.graduation_major && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.graduation_major}</p>}
        </div>

        {/* Experience Level - Card Selection */}
        <div id="group_experience_years">
          <label className="block text-sm font-semibold text-on-surface-variant mb-3 ml-1">Total Pengalaman Kerja</label>
          <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2 p-1 rounded-2xl border ${errors.experience_years ? 'border-error ring-1 ring-error/20' : 'border-outline-variant/60'}`}>
            {experienceOptions.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateFormData({ experience_years: opt.value })}
                className={`flex flex-col items-start gap-0.5 p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                  formData.experience_years === opt.value
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm'
                    : 'border-outline-variant/10 bg-surface-container-low hover:border-outline-variant/30 hover:bg-surface-container-high/50'
                }`}
              >
                <span className={`text-sm font-bold ${formData.experience_years === opt.value ? 'text-primary' : 'text-on-surface'}`}>{opt.label}</span>
                <span className={`text-[10px] ${formData.experience_years === opt.value ? 'text-primary/60' : 'text-outline-variant'}`}>{opt.sub}</span>
              </button>
            ))}
          </div>
          {errors.experience_years && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.experience_years}</p>}
        </div>

        {/* Current Job Title */}
        <div className="group">
          <label className="block text-[13px] font-semibold text-on-surface mb-1.5 ml-0.5" htmlFor="current_job_title">
            Jabatan Terakhir atau Saat Ini <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional - Kosongi jika Anda Fresh Graduate)</span>
          </label>
          <div className="group relative bg-surface-container-lowest rounded-xl transition-all duration-300 hover:border-outline-variant/70 focus-within:ring-4 focus-within:ring-primary/15 focus-within:shadow-lg focus-within:shadow-primary/5 focus-within:border-primary focus-within:bg-surface-container-lowest overflow-hidden">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50 group-focus-within:text-primary transition-colors">
              <span className="material-symbols-outlined">badge</span>
            </div>
            <input
              type="text"
              id="current_job_title"
              name="current_job_title"
              value={formData.current_job_title || ''}
              onChange={handleChange}
              placeholder="Contoh: Senior Project Manager"
              className="w-full bg-transparent border-none py-3 pl-11 pr-4 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-[15px]"
            />
          </div>
        </div>


        {/* Upload Foto Wajib */}
        <div className="pt-4">
          <h3 className="text-sm font-semibold text-on-surface-variant mb-3 ml-1">Upload Foto (Wajib)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            {/* Foto Diri - Portrait (3:4) — takes 2 cols, taller */}
            <div className={`sm:col-span-2 group relative bg-surface-container-lowest rounded-xl border-2 border-dashed transition-all overflow-hidden h-52 sm:h-72 ${errors.photo_self ? 'border-error bg-error/5 pulse-subtle' : 'border-outline-variant/20 hover:border-primary/40'}`} id="group_photo_self">
              {previews.photo_self ? (
                <>
                  <img src={previews.photo_self} alt="Preview Diri" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/40 transition-all flex items-center justify-center gap-2 opacity-0 hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleEditPhoto('photo_self')}
                      className="w-10 h-10 rounded-xl bg-white/90 flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                      title="Edit / Crop"
                    >
                      <span className="material-symbols-outlined text-on-surface text-[15px]">crop</span>
                    </button>
                    <label className="w-10 h-10 rounded-xl bg-white/90 flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer" title="Ganti Foto">
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePhotoSelect(e, 'photo_self')} className="hidden" />
                      <span className="material-symbols-outlined text-on-surface text-[15px]">swap_horiz</span>
                    </label>
                  </div>
                  <div className="absolute top-2 left-2 bg-primary/80 text-white text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">Foto Diri</div>
                </>
              ) : (
                <label className="flex flex-col items-center justify-center h-full cursor-pointer gap-2 p-4">
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePhotoSelect(e, 'photo_self')} className="hidden" required={!formData.photo_self} />
                  <div className="w-14 h-14 rounded-xl bg-primary/8 flex items-center justify-center">
                    <span className="material-symbols-outlined text-3xl text-primary/60">photo_camera</span>
                  </div>
                  <p className="text-sm font-bold text-on-surface">Foto Diri</p>
                  <p className="text-[10px] text-outline-variant text-center">Pasfoto portrait<br/>JPG/PNG/WEBP maks. 10MB</p>
                </label>
              )}
            </div>

            {/* Foto KTP - Landscape — takes 3 cols */}
            <div className="sm:col-span-3 flex flex-col gap-4">
              <div className={`group relative bg-surface-container-lowest rounded-xl border-2 border-dashed transition-all overflow-hidden h-44 flex-shrink-0 ${errors.photo_ktp ? 'border-error bg-error/5 pulse-subtle' : 'border-outline-variant/20 hover:border-primary/40'}`} id="group_photo_ktp">
                {previews.photo_ktp ? (
                  <>
                    <img src={previews.photo_ktp} alt="Preview KTP" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/0 hover:bg-black/40 transition-all flex items-center justify-center gap-2 opacity-0 hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handleEditPhoto('photo_ktp')}
                        className="w-10 h-10 rounded-xl bg-white/90 flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                        title="Edit / Crop"
                      >
                        <span className="material-symbols-outlined text-on-surface text-[15px]">crop</span>
                      </button>
                      <label className="w-10 h-10 rounded-xl bg-white/90 flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer" title="Ganti Foto">
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePhotoSelect(e, 'photo_ktp')} className="hidden" />
                        <span className="material-symbols-outlined text-on-surface text-[15px]">swap_horiz</span>
                      </label>
                    </div>
                    <div className="absolute top-2 left-2 bg-primary/80 text-white text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">KTP</div>
                  </>
                ) : (
                  <label className="flex flex-col items-center justify-center h-full cursor-pointer gap-2 p-4">
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePhotoSelect(e, 'photo_ktp')} className="hidden" required={!formData.photo_ktp} />
                    <div className="w-12 h-12 rounded-xl bg-primary/8 flex items-center justify-center">
                      <span className="material-symbols-outlined text-2xl text-primary/60">badge</span>
                    </div>
                    <p className="text-sm font-bold text-on-surface">Foto KTP</p>
                    <p className="text-[10px] text-outline-variant">JPG/PNG/WEBP maks. 10MB</p>
                  </label>
                )}
              </div>
              {errors.photo_ktp && <div className="-mt-3 px-2 text-error text-[10px] font-bold">{errors.photo_ktp}</div>}
              {/* Helper text below KTP */}
              <div className="flex gap-2.5 items-start p-3 rounded-xl bg-surface-container-low/50 border border-outline-variant/8">
                <span className="material-symbols-outlined text-outline-variant/50 text-lg mt-0.5">info</span>
                <p className="text-[11px] text-outline-variant leading-relaxed">Pastikan foto KTP jelas, tidak buram, dan seluruh informasi terbaca. Foto diri sebaiknya berlatar belakang polos.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Upload Dokumen Opsional */}
        <div className="pt-2">
          <h3 className="text-sm font-semibold text-on-surface-variant mb-1 ml-1">Upload Dokumen Tambahan</h3>
          <p className="text-[11px] text-outline-variant mb-3 ml-1 italic">Opsional — Lampirkan untuk memperkuat peluang Anda. (PDF, JPG, JPEG, PNG, WEBP maks. 20MB per file)</p>
          
          <div className="space-y-3">
            {/* CV */}
            <div>
              <div className="relative bg-surface-container-low rounded-xl hover:bg-surface-container-high/50 transition-all p-3.5 flex items-center gap-3 overflow-hidden group cursor-pointer border border-outline-variant/8 hover:border-primary/20">
                <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(e) => handleFileChange(e, 'document_cv', 'CV / Resume')} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${formData.document_cv ? 'bg-primary/10' : 'bg-surface-container'}`}>
                  <span className={`material-symbols-outlined text-xl ${formData.document_cv ? 'text-primary' : 'text-outline-variant/50'}`}>
                    {formData.document_cv ? 'check_circle' : 'description'}
                  </span>
                </div>
                <div className="flex-1 truncate">
                  <p className="text-sm font-bold text-on-surface">CV / Resume <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span></p>
                  <p className="text-[10px] text-outline-variant truncate">{formData.document_cv?.name || 'PDF, JPG, PNG, WEBP (Maks. 20MB)'}</p>
                </div>
                <span className="material-symbols-outlined text-outline-variant/30 text-[15px]">upload</span>
              </div>
              {errors.document_cv && <p className="text-error text-[11px] font-bold mt-1.5 ml-1 animate-in fade-in">{errors.document_cv}</p>}
            </div>

            {/* Ijazah */}
            <div>
              <div className="relative bg-surface-container-low rounded-xl hover:bg-surface-container-high/50 transition-all p-3.5 flex items-center gap-3 overflow-hidden group cursor-pointer border border-outline-variant/8 hover:border-primary/20">
                <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(e) => handleFileChange(e, 'document_ijazah', 'Ijazah Terakhir')} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${formData.document_ijazah ? 'bg-primary/10' : 'bg-surface-container'}`}>
                  <span className={`material-symbols-outlined text-xl ${formData.document_ijazah ? 'text-primary' : 'text-outline-variant/50'}`}>
                    {formData.document_ijazah ? 'check_circle' : 'workspace_premium'}
                  </span>
                </div>
                <div className="flex-1 truncate">
                  <p className="text-sm font-bold text-on-surface">Ijazah Terakhir <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span></p>
                  <p className="text-[10px] text-outline-variant truncate">{formData.document_ijazah?.name || 'PDF, JPG, PNG, WEBP (Maks. 20MB)'}</p>
                </div>
                <span className="material-symbols-outlined text-outline-variant/30 text-[15px]">upload</span>
              </div>
              {errors.document_ijazah && <p className="text-error text-[11px] font-bold mt-1.5 ml-1 animate-in fade-in">{errors.document_ijazah}</p>}
            </div>

            {/* Transkrip Nilai */}
            <div>
              <div className="relative bg-surface-container-low rounded-xl hover:bg-surface-container-high/50 transition-all p-3.5 flex items-center gap-3 overflow-hidden group cursor-pointer border border-outline-variant/8 hover:border-primary/20">
                <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(e) => handleFileChange(e, 'document_transcript', 'Transkrip Nilai')} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${formData.document_transcript ? 'bg-primary/10' : 'bg-surface-container'}`}>
                  <span className={`material-symbols-outlined text-xl ${formData.document_transcript ? 'text-primary' : 'text-outline-variant/50'}`}>
                    {formData.document_transcript ? 'check_circle' : 'receipt_long'}
                  </span>
                </div>
                <div className="flex-1 truncate">
                  <p className="text-sm font-bold text-on-surface">Transkrip Nilai <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span></p>
                  <p className="text-[10px] text-outline-variant truncate">{formData.document_transcript?.name || 'PDF, JPG, PNG, WEBP (Maks. 20MB)'}</p>
                </div>
                <span className="material-symbols-outlined text-outline-variant/30 text-[15px]">upload</span>
              </div>
              {errors.document_transcript && <p className="text-error text-[11px] font-bold mt-1.5 ml-1 animate-in fade-in">{errors.document_transcript}</p>}
            </div>

            {/* Portfolio File */}
            <div>
              <div className="relative bg-surface-container-low rounded-xl hover:bg-surface-container-high/50 transition-all p-3.5 flex items-center gap-3 overflow-hidden group cursor-pointer border border-outline-variant/8 hover:border-primary/20">
                <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(e) => handleFileChange(e, 'document_portfolio', 'File Portfolio')} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${formData.document_portfolio ? 'bg-primary/10' : 'bg-surface-container'}`}>
                  <span className={`material-symbols-outlined text-xl ${formData.document_portfolio ? 'text-primary' : 'text-outline-variant/50'}`}>
                    {formData.document_portfolio ? 'check_circle' : 'folder_special'}
                  </span>
                </div>
                <div className="flex-1 truncate">
                  <p className="text-sm font-bold text-on-surface">File Portfolio <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span></p>
                  <p className="text-[10px] text-outline-variant truncate">{formData.document_portfolio?.name || 'PDF, JPG, PNG, WEBP (Maks. 20MB)'}</p>
                </div>
                <span className="material-symbols-outlined text-outline-variant/30 text-[15px]">upload</span>
              </div>
              {errors.document_portfolio && <p className="text-error text-[11px] font-bold mt-1.5 ml-1 animate-in fade-in">{errors.document_portfolio}</p>}
            </div>

            {/* Sertifikat - Multiple */}
            <div className="space-y-2">
              <div className="relative bg-surface-container-low rounded-xl hover:bg-surface-container-high/50 transition-all p-3.5 flex items-center gap-3 overflow-hidden group cursor-pointer border border-outline-variant/8 hover:border-primary/20">
                <input 
                  type="file" 
                  accept=".pdf,image/jpeg,image/png,image/webp" 
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    const validFiles: File[] = [];
                    for (const file of files) {
                      if (validateFile(file, 'Sertifikat Pendukung')) {
                        validFiles.push(file);
                      }
                    }
                    if (validFiles.length > 0) {
                      const currentRaw = formData.document_sertifikat;
                      const current = Array.isArray(currentRaw) ? currentRaw : (currentRaw ? [currentRaw] : []);
                      updateFormData({ document_sertifikat: [...current, ...validFiles] });
                    }
                    e.target.value = '';
                  }} 
                  className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                />
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${(formData.document_sertifikat?.length > 0) ? 'bg-primary/10' : 'bg-surface-container'}`}>
                  <span className={`material-symbols-outlined text-xl ${(formData.document_sertifikat?.length > 0) ? 'text-primary' : 'text-outline-variant/50'}`}>
                    {(formData.document_sertifikat?.length > 0) ? 'check_circle' : 'history_edu'}
                  </span>
                </div>
                <div className="flex-1 truncate">
                  <p className="text-sm font-bold text-on-surface">Sertifikat Pendukung <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span></p>
                  <p className="text-[10px] text-outline-variant truncate">
                    {(formData.document_sertifikat?.length > 0)
                      ? `${formData.document_sertifikat.length} file terpilih — klik untuk tambah lagi`
                      : 'Bisa lebih dari 1 file | PDF, JPG, PNG, WEBP (Maks. 20MB)'}
                  </p>
                </div>
                <span className="material-symbols-outlined text-outline-variant/30 text-[15px]">add_circle</span>
              </div>
              {errors.document_sertifikat && <p className="text-error text-[11px] font-bold mt-1.5 ml-1 animate-in fade-in">{errors.document_sertifikat}</p>}

              {/* List of uploaded sertifikat files */}
              {formData.document_sertifikat?.length > 0 && (
                <div className="space-y-1 pl-1">
                  {formData.document_sertifikat.map((file: File, idx: number) => (
                    <div key={`${file.name}-${idx}`} className="flex items-center gap-2 py-1.5 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/5">
                      <span className="material-symbols-outlined text-primary/50 text-sm">attachment</span>
                      <span className="text-xs font-medium text-on-surface flex-1 truncate">{file.name}</span>
                      <span className="text-[9px] text-outline-variant">{(file.size / 1024).toFixed(0)} KB</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...formData.document_sertifikat];
                          updated.splice(idx, 1);
                          updateFormData({ document_sertifikat: updated });
                        }}
                        className="w-6 h-6 rounded-md flex items-center justify-center text-outline-variant hover:text-error hover:bg-error/10 transition-all"
                        title="Hapus file"
                      >
                        <span className="material-symbols-outlined text-sm">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
