'use client';

import { use } from 'react';
import NextImage from 'next/image';
import Link from 'next/link';
import Swal from 'sweetalert2';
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

  const stepsTitle = [
    'Informasi Pribadi',
    'Latar Belakang Profesional',
    'Keahlian & Keterampilan',
    'Review Final',
  ];

  const handleSubmit = async () => {
    setIsSubmitting(true);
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
        let errorBody = 'Silakan periksa kembali data Anda.';
        let serverErrors: Record<string, string[]> = {};
        try {
          const error = await response.json();
          if (error.errors) {
            serverErrors = error.errors;
            const errorList = Object.entries(error.errors).map(([field, msgs]: [string, any]) => {
              const messages = Array.isArray(msgs) ? msgs : [msgs];
              return messages.map((msg: string) => `<li>${msg}</li>`).join('');
            }).join('');
            errorBody = `<ul style="text-align: left; padding-left: 20px; font-size: 14px;">${errorList}</ul>`;
          } else if (error.message) {
            errorBody = error.message;
          }
        } catch {
          errorBody = `Server merespon dengan kode ${response.status}. Silakan coba lagi.`;
        }

        // Specific handling for common HTTP errors
        let errorTitle = 'Oops, Data Belum Lengkap';
        if (response.status === 413) {
          errorTitle = 'Ukuran File Terlalu Besar';
          errorBody = 'Total ukuran file yang Anda upload melebihi batas maksimum. Coba kompres foto atau dokumen Anda terlebih dahulu.';
        } else if (response.status >= 500) {
          errorTitle = 'Kesalahan Server';
          errorBody = 'Terjadi masalah di server kami. Silakan coba beberapa saat lagi.';
        }

        trackEvent('submission_failed', { status: response.status, errors: serverErrors });

        Swal.fire({
          icon: 'error',
          title: errorTitle,
          html: errorBody,
          confirmButtonColor: '#005AC2',
          confirmButtonText: 'Periksa Kembali'
        }).then((result) => {
          if (result.isConfirmed && Object.keys(serverErrors).length > 0) {
            // Map field names to steps for auto-navigation
            const step1Fields = ['name', 'email', 'phone', 'address', 'birth_place', 'birth_date', 'gender', 'position_target', 'portfolio_url', 'github_url'];
            const step2Fields = ['education', 'education_level_id', 'graduation_major', 'experience_years', 'current_job_title', 'photo_ktp', 'photo_self', 'document_cv', 'document_ijazah', 'document_sertifikat', 'document_portfolio', 'document_transcript'];
            
            const errorFields = Object.keys(serverErrors);
            let targetStep = currentStep;
            
            // Find the earliest step with errors
            if (errorFields.some(f => step1Fields.includes(f))) {
              targetStep = 1;
            } else if (errorFields.some(f => step2Fields.includes(f))) {
              targetStep = 2;
            }

            // Set validation errors for display
            const newErrors: Record<string, string> = {};
            errorFields.forEach(field => {
              const msgs = serverErrors[field];
              newErrors[field] = Array.isArray(msgs) ? msgs[0] : msgs;
            });
            setErrors(newErrors);
            
            // Navigate to the step with errors
            if (targetStep !== currentStep) {
              setCurrentStep(targetStep);
            }

            // Scroll to the first error field after step renders
            setTimeout(() => {
              const firstErrorField = errorFields[0];
              const el = document.getElementById(`group_${firstErrorField}`) 
                || document.querySelector(`[name="${firstErrorField}"]`)
                || document.querySelector('.border-error');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }, 300);
          }
        });
      }
    } catch (err: any) {
      console.error('Submission error:', err);
      
      // Differentiate between timeout and network error
      const isTimeout = err?.name === 'AbortError';
      Swal.fire({
        icon: 'error',
        title: isTimeout ? 'Waktu Habis' : 'Koneksi Terputus',
        text: isTimeout 
          ? 'Proses upload memakan waktu terlalu lama. Pastikan koneksi internet Anda stabil dan coba lagi.'
          : 'Kesalahan jaringan. Silakan cek sinyal Anda dan coba lagi.',
        confirmButtonColor: '#005AC2',
        confirmButtonText: 'Coba Lagi'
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
    // Small delay to ensure error elements are rendered with class
    setTimeout(() => {
      const firstError = document.querySelector('.border-error, [id^="group_"].border-error');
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
        Swal.fire({
          icon: 'warning',
          title: 'Data Belum Lengkap',
          text: 'Harap lengkapi semua bagian yang bertanda merah sebelum mengirim lamaran.',
          confirmButtonColor: '#005AC2'
        });
        trackEvent('frontend_validation_error', { step: currentStep, errors: validateStep(currentStep) ? {} : 'Data incomplete' });
      }
    } else {
      if (validateStep(currentStep)) {
        trackEvent('form_step_change', { from: currentStep, to: currentStep + 1 });
        nextStep();
        setErrors({}); // Clear errors for next step
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        scrollToError();
        Swal.fire({
          icon: 'warning',
          title: 'Data Belum Lengkap',
          text: 'Harap lengkapi semua bagian yang bertanda merah sebelum melanjutkan ke tahap berikutnya.',
          confirmButtonColor: '#005AC2'
        });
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
        return <Step3 formData={formData} updateFormData={updateFormData} campaign={campaign} nextStep={handleNext} prevStep={prevStep} errors={errors} />;
      case 4:
        return <Step4 formData={formData} setStep={(s) => setCurrentStep(s)} campaign={campaign} />;
      default:
        return <Step1 formData={formData} updateFormData={updateFormData} campaign={campaign} errors={errors} />;
    }
  };

  return (
    <div className="bg-background text-on-background font-body min-h-screen flex flex-col">
      {/* Top Navigation */}
      <nav className="fixed top-0 w-full z-50 glass-card border-b border-outline-variant/30 shadow-sm flex justify-between items-center px-6 h-16">
        <div className="flex items-center gap-4">
          <NextImage src="/logo-hbm.png" alt="HBM Logo" width={32} height={32} className="object-contain" />
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
            <span className="text-lg font-bold text-on-surface font-headline tracking-tight leading-tight">HBM Recruitment</span>
            {campaign && (
              <span className="hidden sm:inline-block px-2 py-0.5 bg-primary-container text-on-primary-container text-[10px] font-bold rounded uppercase">
                {campaign.title}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Link 
            href={`/${token}`}
            className="text-on-surface-variant hover:text-primary transition-colors text-sm font-medium"
          >
            Batalkan Lamaran
          </Link>
        </div>
      </nav>

      <main className={`flex-grow pt-24 pb-32 px-4 sm:px-6 lg:px-8 mx-auto w-full transition-all duration-500 ${currentStep === 4 ? 'max-w-5xl' : 'max-w-3xl'}`}>
        {/* Progress Stepper */}
        <div className="mb-12">
          {!isSubmitted && (
            <>
              <div className="flex justify-between items-end mb-4">
                <div>
                  <span className="text-primary font-bold font-headline text-sm tracking-wider uppercase">
                    Tahap {currentStep} dari {totalSteps}
                  </span>
                  <h1 className="text-3xl font-extrabold text-on-surface font-headline tracking-tight mt-1">
                    {stepsTitle[currentStep - 1]}
                  </h1>
                </div>
                <div className="hidden sm:block text-right">
                  {currentStep < totalSteps && (
                    <span className="text-on-surface-variant text-sm font-medium">
                      Berikutnya: {stepsTitle[currentStep]}
                    </span>
                  )}
                </div>
              </div>
              
              {/* Soft Progress Indicator */}
              <div className="flex gap-2 h-1.5 w-full">
                {[...Array(totalSteps)].map((_, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-full transition-all duration-500 ${
                      i + 1 <= currentStep ? 'bg-primary' : 'bg-primary-container'
                    }`}
                  ></div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Application Form Canvas */}
        {renderStep()}
      </main>

      {/* Sticky Bottom Navigation Bar */}
      {!isSubmitted && (
        <footer className="fixed bottom-0 left-0 w-full z-50 glass-card border-t border-outline-variant/30 px-6 py-6 sm:py-8 shadow-[0_-4px_20px_rgba(0,90,194,0.05)]">
          <div className={`mx-auto flex items-center justify-between gap-6 transition-all duration-500 ${currentStep === 4 ? 'max-w-5xl' : 'max-w-3xl'}`}>
            <button
              onClick={() => {
                trackEvent('form_step_change', { from: currentStep, to: currentStep - 1 });
                prevStep();
              }}
              disabled={isFirstStep || isSubmitting}
              className={`flex items-center gap-1.5 sm:gap-2 font-semibold px-2 sm:px-4 py-2 transition-all ${
                isFirstStep ? 'invisible pointer-events-none' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span className="text-sm sm:text-base">Kembali</span>
            </button>
            
            <div className="flex-grow sm:flex-grow-0 flex items-center gap-2 sm:gap-4 w-auto sm:w-auto">
              {currentStep < highestStep && (
                <button
                  onClick={() => {
                    if (validateStep(currentStep)) {
                      setCurrentStep(highestStep);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                      scrollToError();
                      Swal.fire({
                        icon: 'warning',
                        title: 'Data Belum Lengkap',
                        text: 'Harap lengkapi semua bagian yang bertanda merah sebelum melompat ke tahap berikutnya.',
                        confirmButtonColor: '#005AC2'
                      });
                      trackEvent('frontend_validation_error', { step: currentStep, errors: 'Jump failed' });
                    }
                  }}
                  disabled={isSubmitting}
                  className="hidden sm:flex text-primary font-bold text-sm items-center gap-1 hover:underline px-4 transition-all"
                >
                  Ke Tahap {highestStep} <span className="material-symbols-outlined text-[16px]">fast_forward</span>
                </button>
              )}
              
              <button
                onClick={handleNext}
                disabled={isSubmitting}
                className={`flex-1 sm:flex-none signature-texture-cta font-bold py-3.5 sm:py-4 px-6 sm:px-12 rounded-2xl shadow-lg hover:shadow-primary/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 sm:gap-3 relative overflow-hidden group ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                <div className="absolute inset-0 border-t border-white/10 rounded-2xl pointer-events-none"></div>
                {isSubmitting ? (
                  <span className="animate-pulse text-sm sm:text-base">Memproses...</span>
                ) : (
                  <>
                    <span className="font-headline text-sm sm:text-lg tracking-tight">
                      {isLastStep ? 'Kirim Lamaran Sekarang' : 'Simpan & Lanjutkan'}
                    </span>
                    <span className="material-symbols-outlined text-[18px] sm:text-[20px]">arrow_forward</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Background Decorative Elements */}
      <div className="fixed top-0 right-0 -z-10 w-1/3 h-1/2 bg-primary/5 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/4"></div>
      <div className="fixed bottom-0 left-0 -z-10 w-1/4 h-1/3 bg-tertiary/5 blur-[100px] rounded-full -translate-x-1/4 translate-y-1/4"></div>
    </div>
  );
}
