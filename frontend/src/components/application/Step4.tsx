'use client';

interface Step4Props {
  formData: any;
  setStep: (step: number) => void;
  campaign?: any;
}

export default function Step4({ formData, setStep, campaign }: Step4Props) {
  const dynamicQuestions = campaign?.questions || [];

  // Visibility Logic: Check if a question should have been shown
  const isQuestionVisible = (q: any): boolean => {
    if (!q.parent_id) return true;
    const parent = dynamicQuestions.find((p: any) => p.id === q.parent_id);
    if (!parent) return false;
    if (!isQuestionVisible(parent)) return false;
    const parentAnswer = formData.dynamic_answers?.[parent.id];
    const trigger = q.logic_rules?.trigger_value;
    if (!parentAnswer || !trigger) return false;
    if (Array.isArray(parentAnswer)) return parentAnswer.includes(trigger);
    return String(parentAnswer).toLowerCase() === String(trigger).toLowerCase();
  };

  const visibleQuestions = dynamicQuestions.filter(isQuestionVisible);

  const formatDate = (dateString?: string) => {
    if (!dateString) return '—';
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(date);
    } catch (e) {
      return dateString;
    }
  };

  const getAnswerText = (q: any) => {
    const value = formData.dynamic_answers?.[q.id];
    const file = formData.files?.[q.id];

    if (q.type === 'file' && file) {
      return (
        <div className="flex items-center gap-1.5 text-primary text-sm font-medium">
          <span className="material-symbols-outlined text-[14px]">attachment</span>
          <span>{file.name}</span>
        </div>
      );
    }

    if (!value) return <span className="text-outline italic text-xs">Tidak diisi</span>;
    if (Array.isArray(value)) return value.join(', ');
    
    if (q.type === 'textarea') {
      return (
        <div 
          className="prose prose-sm max-w-none text-on-surface font-medium prose-p:my-0.5 prose-li:my-0 select-none pointer-events-none"
          dangerouslySetInnerHTML={{ __html: String(value) }} 
        />
      );
    }
    
    return String(value);
  };

  // Reusable field renderer
  const Field = ({ label, value, colSpan = 1 }: { label: string; value: React.ReactNode; colSpan?: number }) => (
    <div className={colSpan === 2 ? 'sm:col-span-2' : ''}>
      <p className="text-[11px] font-semibold text-on-surface-variant/70 uppercase tracking-wider mb-1">{label}</p>
      <div className="text-sm font-medium text-on-surface leading-relaxed">{value || '—'}</div>
    </div>
  );

  // Section header with edit button
  const SectionHeader = ({ icon, iconColor, title, step, editColor }: { icon: string; iconColor: string; title: string; step: number; editColor: string }) => (
    <div className="flex items-center justify-between mb-5 pb-3 border-b border-outline-variant/10">
      <div className="flex items-center gap-2.5">
        <div className={`w-8 h-8 ${iconColor} rounded-lg flex items-center justify-center`}>
          <span className="material-symbols-outlined text-[18px]">{icon}</span>
        </div>
        <h3 className="font-headline text-base font-bold text-on-surface">{title}</h3>
      </div>
      <button
        onClick={() => setStep(step)}
        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider ${editColor} transition-all hover:scale-[1.02] active:scale-[0.98]`}
      >
        <span className="material-symbols-outlined text-[14px]">edit</span>
        Ubah
      </button>
    </div>
  );

  // File status badge
  const FileBadge = ({ label, file, required = false }: { label: string; file: any; required?: boolean }) => (
    <div className="flex items-center gap-2.5 py-2 px-3 rounded-lg bg-surface-container-low/50">
      <span className={`material-symbols-outlined text-[16px] ${file ? 'text-success' : required ? 'text-error' : 'text-outline'}`}>
        {file ? 'check_circle' : required ? 'error' : 'remove'}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-on-surface truncate">{label} {required && <span className="text-error">*</span>}</p>
        <p className="text-[10px] text-on-surface-variant truncate">{file?.name || (required ? 'Wajib diunggah' : 'Opsional')}</p>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-5">

        {/* Card: Informasi Pribadi */}
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10 ambient-shadow">
          <SectionHeader icon="person" iconColor="bg-primary/10 text-primary" title="Informasi Pribadi" step={1} editColor="text-primary bg-primary/5 hover:bg-primary/10" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Nama Lengkap" value={formData.name} />
            <Field label="Nomor Telepon" value={formData.phone} />
            <Field label="Alamat Email" value={formData.email} colSpan={2} />
            <Field label="Tempat, Tanggal Lahir" value={`${formData.birth_place || '—'}, ${formatDate(formData.birth_date)}`} colSpan={2} />
            <Field label="Alamat Lengkap" value={formData.address} colSpan={2} />
            <Field label="Target Posisi" value={
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-primary/10 text-primary">
                {campaign?.title || '—'}
              </span>
            } colSpan={2} />
          </div>
        </div>

        {/* Card: Rekam Jejak Profesional */}
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10 ambient-shadow">
          <SectionHeader icon="work" iconColor="bg-tertiary/10 text-tertiary" title="Rekam Jejak Profesional" step={2} editColor="text-tertiary bg-tertiary/5 hover:bg-tertiary/10" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Jabatan Terakhir" value={formData.current_job_title} colSpan={2} />
            <Field label="Durasi Pengalaman" value={
              formData.experience_years ? (
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[14px] text-tertiary">history</span>
                  {formData.experience_years}
                </span>
              ) : '—'
            } />
            <Field label="Pendidikan Terakhir" value={
              <div className="space-y-1">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-tertiary/10 text-tertiary uppercase tracking-wider">
                  {formData.education?.replace('-', ' ') || '—'}
                </span>
                {formData.graduation_major && (
                  <p className="text-xs text-on-surface-variant">{formData.graduation_major}</p>
                )}
              </div>
            } />
          </div>
        </div>

        {/* Card: Dokumen Pendukung */}
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10 ambient-shadow">
          <SectionHeader icon="folder" iconColor="bg-secondary/10 text-secondary" title="Dokumen Pendukung" step={2} editColor="text-secondary bg-secondary/5 hover:bg-secondary/10" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FileBadge label="Foto KTP" file={formData.photo_ktp} required />
            <FileBadge label="Foto Diri" file={formData.photo_self} required />
            <FileBadge label="Curriculum Vitae" file={formData.document_cv} />
            <FileBadge label="Ijazah" file={formData.document_ijazah} />
            <div className="sm:col-span-2">
              <FileBadge
                label={`Sertifikat (${formData.document_sertifikat?.length || 0} file)`}
                file={formData.document_sertifikat?.length > 0 ? { name: `${formData.document_sertifikat.length} file terlampir` } : null}
              />
            </div>
          </div>
        </div>

        {/* Card: Kualifikasi Khusus */}
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10 ambient-shadow">
          <SectionHeader icon="analytics" iconColor="bg-primary/10 text-primary" title="Kualifikasi Khusus" step={3} editColor="text-primary bg-primary/5 hover:bg-primary/10" />
          {visibleQuestions.length > 0 ? (
            <div className="space-y-3">
              {visibleQuestions.map((q: any) => (
                <div key={q.id} className="py-3 px-4 rounded-xl bg-surface-container-low/30 border border-outline-variant/60 hover:border-outline-variant/15 transition-colors">
                  <p className="text-[11px] font-semibold text-on-surface-variant/70 uppercase tracking-wider mb-1">{q.question}</p>
                  <div className="text-sm font-medium text-on-surface">{getAnswerText(q)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-5 bg-surface-container-low/30 rounded-xl">
              <p className="text-xs text-on-surface-variant italic">Tidak ada pertanyaan tambahan yang diisi.</p>
            </div>
          )}
        </div>
      </div>

      {/* Sidebar: Konfirmasi Akhir */}
      <div className="space-y-5">
        <div className="sticky top-24">
          <div className="bg-surface-container p-6 rounded-2xl shadow-lg border border-white/15 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/8 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            
            <h3 className="font-headline font-bold text-base mb-5 relative z-10">Konfirmasi Akhir</h3>
            
            <div className="space-y-4 relative z-10">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">Validitas Data</span>
                <span className="text-[10px] font-bold text-on-primary bg-success px-2.5 py-1 rounded-full uppercase">Siap Kirim</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">Metode Seleksi</span>
                <span className="text-[10px] font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full uppercase">Core Scoring</span>
              </div>
              
              <hr className="border-outline-variant/10 my-4"/>
              
              <p className="text-[11px] text-on-surface-variant leading-relaxed">
                Sistem kami akan melakukan pemindaian otomatis terhadap kualifikasi Anda berdasarkan standar performa HBM Corporation. Pastikan seluruh data akurat.
              </p>

              <div className="bg-primary/5 p-3 rounded-xl flex items-center gap-2.5 border border-primary/10">
                <span className="material-symbols-outlined text-primary text-[15px]">verified</span>
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider leading-tight">Data enkripsi aktif</span>
              </div>
            </div>
          </div>
          
          <div className="mt-4 flex flex-col gap-1 px-4 italic text-[10px] text-on-surface-variant text-center opacity-50">
            <p>Dengan klik 'Kirim Lamaran Sekarang' di bawah,</p>
            <p>Anda menyetujui syarat & ketentuan rekrutmen kami.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
