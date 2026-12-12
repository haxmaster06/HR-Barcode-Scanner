'use client';

import { use } from 'react';
import NextImage from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { toast } from 'sonner';
import StepFooter from '@/components/application/StepFooter';
import { useMultiStepForm } from '@/hooks/useMultiStepForm';
import Step1 from '@/components/application/Step1';
import Step2 from '@/components/application/Step2';
import Step3 from '@/components/application/Step3';
import Step4 from '@/components/application/Step4';
import SuccessPage from '@/components/application/SuccessPage';
import { useState, useEffect } from 'react';
import { useAuditTracker } from '@/hooks/useAuditTracker';

export default function ApplicationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const totalSteps = 4;
  const { currentStep, highestStep, setCurrentStep, formData, updateFormData, nextStep, prevStep, isFirstStep, isLastStep, clearStorage, isLoaded } = useMultiStepForm(totalSteps, `hbm_applicant_form_${token}`);
  const { trackEvent } = useAuditTracker(token);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [campaign, setCampaign] = useState<any>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<{ title: string; items: string[] } | null>(null);
  const [direction, setDirection] = useState(1);
  const formShake = useAnimationControls();
  /** Pindah tahap dengan arah animasi yang benar (maju = geser kiri, mundur = geser kanan). */
  const goTo = (step: number) => {
    setDirection(step >= currentStep ? 1 : -1);
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const fetchCampaign = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns/${token}`);
        if (response.ok) {
          const result = await response.json();
          setCampaign(result.data);
        } else if (response.status === 410) {
          window.location.href = `/${token}`;
        }
      } catch (err) {
        console.error('Failed to fetch campaign:', err);
      }
    };
    fetchCampaign();
  }, [token]);

  const stepsTitle = ['Data pribadi', 'Pendidikan & dokumen', 'Pertanyaan', 'Periksa & kirim'];

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const data = new FormData();
      
      // Append basic info
      Object.keys(formData).forEach(key => {
        if (key !== 'dynamic_answers' && key !== 'files') {
           if (Array.isArray(formData[key])) {
             // Handle array (like multiple sertifikat files)
             formData[key].forEach((item: any) => {
               data.append(`${key}[]`, item);
             });
           } else {
             data.append(key, formData[key]);
           }
        }
      });

      // Append dynamic answers (json)
      if (formData.dynamic_answers) {
        data.append('dynamic_answers', JSON.stringify(formData.dynamic_answers));
      }

      // Append files
      if (formData.files) {
        Object.keys(formData.files).forEach(questionId => {
          const file = formData.files[questionId];
          if (file) {
            data.append(`files[${questionId}]`, file);
          }
        });
      }

      // Append session_id for audit logging in backend
      const sessionId = typeof window !== 'undefined' ? sessionStorage.getItem('audit_session_id') : null;
      if (sessionId) {
        data.append('session_id', sessionId);
      }

      // Use AbortController for timeout (5 minutes for slow mobile connections)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 min timeout

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns/${token}/apply`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
        body: data,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        setIsSubmitted(true);
        clearStorage();
      } else {
        let items: string[] = [];
        let serverErrors: Record<string, string[]> = {};
        try {
          const error = await response.json();
          if (error.errors) {
            serverErrors = error.errors;
            items = Object.values(error.errors).flatMap((msgs) => (Array.isArray(msgs) ? msgs : [String(msgs)]));
          } else if (error.message) {
            items = [error.message];
          }
        } catch {
          items = [`Server merespons dengan kode ${response.status}. Silakan coba lagi.`];
        }

        let title = 'Ada data yang perlu diperbaiki';
        if (response.status === 413) {
          title = 'Ukuran file terlalu besar';
          items = ['Total ukuran file melebihi batas. Kompres foto atau dokumen lalu coba lagi.'];
        } else if (response.status >= 500) {
          title = 'Server sedang bermasalah';
          items = ['Silakan coba beberapa saat lagi — isian Anda tetap tersimpan.'];
        }

        trackEvent('submission_failed', { status: response.status, errors: serverErrors });
        setSubmitError({ title, items });
        toast.error(title);

        if (Object.keys(serverErrors).length > 0) {
          // Arahkan ke tahap paling awal yang punya kesalahan
          const step1Fields = ['name', 'email', 'phone', 'address', 'birth_place', 'birth_date', 'gender', 'portfolio_url', 'github_url'];
          const step2Fields = ['education', 'education_level_id', 'graduation_major', 'experience_years', 'current_job_title', 'photo_ktp', 'photo_self', 'document_cv', 'document_ijazah', 'document_sertifikat', 'document_portfolio', 'document_transcript'];
          const errorFields = Object.keys(serverErrors);
          const targetStep = errorFields.some((f) => step1Fields.includes(f)) ? 1 : errorFields.some((f) => step2Fields.includes(f)) ? 2 : currentStep;

          const newErrors: Record<string, string> = {};
          errorFields.forEach((field) => {
            const msgs = serverErrors[field];
            newErrors[field] = Array.isArray(msgs) ? msgs[0] : msgs;
          });
          setErrors(newErrors);
          if (targetStep !== currentStep) goTo(targetStep);

          setTimeout(() => {
            const el = document.getElementById(`group_${errorFields[0]}`) || document.querySelector(`[name="${errorFields[0]}"]`) || document.querySelector('.field--error');
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 400);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    } catch (err: any) {
      console.error('Submission error:', err);
      
      // Differentiate between timeout and network error
      const isTimeout = err?.name === 'AbortError';
      toast.error(isTimeout ? 'Waktu unggah habis' : 'Koneksi terputus', {
        description: isTimeout
          ? 'Unggahan terlalu lama. Pastikan sinyal stabil, lalu tekan Kirim lagi — isian Anda tetap tersimpan.'
          : 'Periksa sinyal internet Anda, lalu tekan Kirim lagi — isian Anda tetap tersimpan.',
        duration: 8000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (step === 1) {
      if (!formData.name?.trim()) newErrors.name = 'Nama lengkap wajib diisi';
      if (!formData.gender) newErrors.gender = 'Pilih jenis kelamin Anda';
      if (formData.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'Format email tidak valid';
      }
      if (!formData.phone?.trim()) newErrors.phone = 'Nomor telepon wajib diisi';
      if (!formData.address?.trim()) newErrors.address = 'Alamat lengkap wajib diisi';
      if (!formData.birth_place?.trim()) newErrors.birth_place = 'Tempat lahir wajib diisi';
      if (!formData.birth_date) newErrors.birth_date = 'Tanggal lahir wajib diisi';
    } else if (step === 2) {
      if (!formData.education_level_id) newErrors.education = 'Pilih pendidikan terakhir Anda';
      if (!formData.graduation_major?.trim()) newErrors.graduation_major = 'Jurusan/Institusi wajib diisi';
      if (!formData.experience_years) newErrors.experience_years = 'Pilih total pengalaman kerja Anda';
      if (!formData.photo_self) newErrors.photo_self = 'Foto diri wajib diunggah';
      if (!formData.photo_ktp) newErrors.photo_ktp = 'Foto KTP wajib diunggah';
    } else if (step === 3) {
      // Step 3 is internally validated, but this is a fail-safe
      // Actually we'll skip global validation for Step 3 since it's dynamic
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const scrollToError = () => {
    formShake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
    // Small delay to ensure error elements are rendered with class
    setTimeout(() => {
      const firstError = document.querySelector('.field--error, .field-error, .border-error');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleNext = () => {
    if (isLastStep) {
      if (validateStep(currentStep)) {
        handleSubmit();
      } else {
        scrollToError();
        toast.warning('Lengkapi bagian yang bertanda merah dulu.');
        trackEvent('frontend_validation_error', { step: currentStep, errors: validateStep(currentStep) ? {} : 'Data incomplete' });
      }
    } else {
      if (validateStep(currentStep)) {
        trackEvent('form_step_change', { from: currentStep, to: currentStep + 1 });
        setDirection(1);
        nextStep();
        setErrors({}); // Clear errors for next step
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        scrollToError();
        toast.warning('Lengkapi bagian yang bertanda merah dulu.');
        trackEvent('frontend_validation_error', { step: currentStep, errors: 'Data incomplete' });
      }
    }
  };

  const renderStep = () => {
    if (isSubmitted) return <SuccessPage />;

    switch (currentStep) {
      case 1:
        return <Step1 formData={formData} updateFormData={updateFormData} campaign={campaign} errors={errors} />;
      case 2:
        return <Step2 formData={formData} updateFormData={updateFormData} campaign={campaign} errors={errors} />;
      case 3:
        return <Step3 formData={formData} updateFormData={updateFormData} campaign={campaign} nextStep={handleNext} prevStep={() => { setDirection(-1); prevStep(); }} errors={errors} />;
      case 4:
        return <Step4 formData={formData} setStep={goTo} campaign={campaign} />;
      default:
        return <Step1 formData={formData} updateFormData={updateFormData} campaign={campaign} errors={errors} />;
    }
  };

  const jumpToLatest = () => {
    if (validateStep(currentStep)) {
      goTo(highestStep);
    } else {
      scrollToError();
      toast.warning('Lengkapi bagian yang bertanda merah dulu.');
      trackEvent('frontend_validation_error', { step: currentStep, errors: 'Jump failed' });
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-surface font-body text-on-surface">
      {/* Bilah atas ringkas */}
      <nav className="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-3 border-b border-outline-variant/30 bg-white/90 px-4 backdrop-blur-md">
        <NextImage src="/logo-hbm.png" alt="HBM" width={28} height={28} className="object-contain" />
        <span className="min-w-0 flex-1 truncate type-heading text-on-surface">{campaign?.title || 'Lamaran kerja'}</span>
        {!isSubmitted && (
          <Link href={`/${token}`} className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-2 type-meta font-semibold text-on-surface-variant hover:text-primary" title="Isian tersimpan otomatis di perangkat ini">
            <span className="material-symbols-outlined text-[18px]">bookmark</span>
            Lanjut nanti
          </Link>
        )}
      </nav>

      <main className={`mx-auto w-full flex-grow px-4 pb-36 pt-20 transition-[max-width] duration-500 sm:px-6 ${currentStep === 4 && !isSubmitted ? 'max-w-5xl' : 'max-w-2xl'}`}>
        {/* Progres tahap */}
        {!isSubmitted && (
          <header className="mb-6">
            <p className="type-overline text-primary">Tahap {currentStep} dari {totalSteps}</p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.h1
                key={currentStep}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="mt-1 type-display text-on-surface"
              >
                {stepsTitle[currentStep - 1]}
              </motion.h1>
            </AnimatePresence>
            <div className="mt-4 flex gap-1.5" aria-hidden>
              {Array.from({ length: totalSteps }, (_, i) => (
                <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/12">
                  <motion.div
                    className="h-full origin-left rounded-full bg-primary"
                    initial={false}
                    animate={{ scaleX: i + 1 <= currentStep ? 1 : 0 }}
                    transition={{ type: 'spring', stiffness: 160, damping: 22, delay: i + 1 === currentStep ? 0.1 : 0 }}
                  />
                </div>
              ))}
            </div>
            {currentStep < totalSteps && <p className="mt-2 type-meta text-on-surface-variant">Berikutnya: {stepsTitle[currentStep]}</p>}
          </header>
        )}

        {/* Kesalahan dari server — tampil di tempat, bukan popup */}
        <AnimatePresence>
          {submitError && !isSubmitted && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="mb-5 rounded-2xl bg-white p-4 shadow-float ring-2 ring-error/30"
            >
              <p className="flex items-center gap-2 type-heading text-error">
                <span className="material-symbols-outlined">error</span>
                {submitError.title}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-9 type-meta text-on-surface">
                {submitError.items.map((it) => <li key={it}>{it}</li>)}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Kanvas form — bergeser sesuai arah */}
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={isSubmitted ? 'done' : currentStep}
            custom={direction}
            initial={{ opacity: 0, x: direction * 56 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -56 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
          >
            <motion.div animate={formShake}>{renderStep()}</motion.div>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Navigasi bawah (tahap 3 memakai footer internalnya sendiri untuk paginasi pertanyaan) */}
      {!isSubmitted && currentStep !== 3 && (
        <StepFooter
          onBack={() => {
            trackEvent('form_step_change', { from: currentStep, to: currentStep - 1 });
            setDirection(-1);
            prevStep();
          }}
          backHidden={isFirstStep}
          onNext={handleNext}
          loading={isSubmitting}
          wide={currentStep === 4}
          nextLabel={isLastStep ? 'Kirim lamaran' : 'Lanjut'}
          nextIcon={isLastStep ? 'send' : 'arrow_forward'}
          extra={
            currentStep < highestStep && (
              <button
                type="button"
                onClick={jumpToLatest}
                disabled={isSubmitting}
                className="flex min-h-14 items-center gap-1 rounded-2xl px-3 type-meta font-bold text-primary active:bg-primary/5"
                title={`Lompat ke tahap ${highestStep}`}
              >
                <span className="material-symbols-outlined">fast_forward</span>
                <span className="max-sm:sr-only">Ke tahap {highestStep}</span>
              </button>
            )
          }
        />
      )}
    </div>
  );
}
