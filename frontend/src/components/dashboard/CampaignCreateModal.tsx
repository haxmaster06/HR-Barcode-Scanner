'use client';

import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import SmartAutocomplete from '@/components/dashboard/shared/SmartAutocomplete';

interface CampaignCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CampaignCreateModal({ isOpen, onClose, onSuccess }: CampaignCreateModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingLocations, setExistingLocations] = useState<string[]>([]);
  const [educationName, setEducationName] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    location: '',
    seniority: 'Mid-Level',
    target_salary: '',
    description: '',
    barcode_expiry_type: 'unlimited',
    expires_at: '',
    closed_at: '',
    min_education_id: '' as string | number,
  });

  // Fetch existing locations for suggestions
  useEffect(() => {
    if (!isOpen) return;
    
    const fetchLocations = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns`);
        const json = await response.json();
        if (json.status === 'success') {
          const locs = Array.from(new Set(json.data.map((c: any) => c.location))).filter(Boolean) as string[];
          setExistingLocations(locs);
        }
      } catch (err) {
        console.error('Failed to fetch locations:', err);
      }
    };
    fetchLocations();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        title: '',
        department: '',
        location: '',
        seniority: 'Mid-Level',
        target_salary: '',
        description: '',
        barcode_expiry_type: 'unlimited',
        expires_at: '',
        closed_at: '',
        min_education_id: '',
      });
      setEducationName('');
    }
  }, [isOpen]);

  if (!isOpen) return null;


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const payloadDate = formData.closed_at.trim() === '' ? null : formData.closed_at.trim();
      const expiresDate = formData.barcode_expiry_type === 'unlimited' ? null : (formData.expires_at.trim() === '' ? null : formData.expires_at.trim());

      const payload = {
        ...formData,
        closed_at: payloadDate,
        expires_at: expiresDate
      };

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok) {
        Swal.fire({
          title: 'Berhasil!',
          text: 'Kampanye rekrutmen berhasil diinisialisasi.',
          icon: 'success',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
        });
        onSuccess();
        onClose();
      } else {
        console.error('Failed to create campaign:', result);
        
        let errorDetails = '';
        if (result.errors) {
          errorDetails = '<ul class="text-left text-xs text-red-500 mt-2 list-disc pl-5">';
          Object.values(result.errors).flat().forEach((err: any) => {
            errorDetails += `<li>${err}</li>`;
          });
          errorDetails += '</ul>';
        }

        Swal.fire({
          title: 'Gagal Membuat Kampanye!',
          html: `Periksa kembali form Anda.<br/>${errorDetails || result.message || ''}`,
          icon: 'error',
          confirmButtonText: 'OK',
          confirmButtonColor: '#3085d6',
        });
      }
    } catch (error) {
      console.error('Error creating campaign:', error);
      Swal.fire({
        title: 'Kesalahan Jaringan!',
        text: 'Gagal terhubung ke server. Silakan coba beberapa saat lagi.',
        icon: 'error',
        confirmButtonText: 'OK',
        confirmButtonColor: '#3085d6',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal Container */}
      <div className="relative w-full max-w-4xl bg-surface-container-lowest rounded-3xl shadow-2xl border border-outline-variant/20 flex flex-col max-h-[95vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-outline-variant/10">
          <div>
            <h2 className="text-2xl font-headline font-extrabold text-on-background tracking-tight">Launch Campaign</h2>
            <p className="text-on-surface-variant text-sm mt-1">Define your recruitment target and generate a unique QR token.</p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-surface-container hover:bg-surface-container-high transition-colors text-on-surface-variant flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="overflow-y-auto px-8 py-6 custom-scrollbar">
          <form id="campaign-form" onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <SmartAutocomplete
                  required
                  label="Position Title *"
                  placeholder="e.g. Senior Machine Learning Engineer"
                  value={formData.title}
                  onChange={(val) => setFormData({ ...formData, title: val })}
                  apiEndpoint="/master/job-titles"
                  storeEndpoint="/master/job-titles"
                />
              </div>

              <div>
                <SmartAutocomplete
                  required
                  label="Department *"
                  placeholder="e.g. Engineering"
                  value={formData.department}
                  onChange={(val) => setFormData({ ...formData, department: val })}
                  apiEndpoint="/master/departments"
                  storeEndpoint="/master/departments"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-2 ml-1">Location *</label>
                <input
                  required
                  type="text"
                  list="location-suggestions"
                  placeholder="e.g. Remote / Jakarta"
                  className="input-modern"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
                <datalist id="location-suggestions">
                  {existingLocations.map((loc, idx) => (
                    <option key={idx} value={loc} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-2 ml-1">Seniority Level</label>
                <select
                  className="input-modern"
                  value={formData.seniority}
                  onChange={(e) => setFormData({ ...formData, seniority: e.target.value })}
                >
                  <option value="Entry-Level">Entry-Level</option>
                  <option value="Mid-Level">Mid-Level</option>
                  <option value="Senior">Senior</option>
                  <option value="Lead / Principal">Lead / Principal</option>
                  <option value="Executive">Executive</option>
                </select>
              </div>

              <div>
                <SmartAutocomplete
                  label="Pendidikan Minimal"
                  placeholder="e.g. SMA/SMK, S1 Teknik"
                  value={educationName}
                  onChange={(val) => setFormData({ ...formData, min_education_id: val })}
                  onSelect={(item) => setEducationName(item.name)}
                  apiEndpoint="/master/education-levels"
                  storeEndpoint="/master/education-levels"
                  valueKey="id"
                  allowNew={false}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-2 ml-1">Target Salary (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Rp 20M - 30M"
                  className="input-modern"
                  value={formData.target_salary}
                  onChange={(e) => setFormData({ ...formData, target_salary: e.target.value })}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-2 ml-1">Batas Akhir Lamaran (Job Deadline)</label>
                <input
                  type="date"
                  className="input-modern"
                  value={formData.closed_at}
                  onChange={(e) => setFormData({ ...formData, closed_at: e.target.value })}
                />
                <p className="text-[10px] text-outline-variant/70 italic mt-1 ml-1">Kosongkan jika lowongan ini tidak memiliki batas waktu (Selamanya).</p>
              </div>
            </div>


            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-2 ml-1">Internal Description / Notes</label>
              <textarea
                rows={4}
                placeholder="Outline specific requirements or campaign goals..."
                className="input-modern resize-none"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Barcode Expiry Configuration */}
            <div className="bg-primary/5 p-6 rounded-2xl border border-primary/10 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary text-[20px]">timer</span>
                  <h3 className="text-sm font-bold text-on-surface">Konfigurasi Masa Berlaku Barcode</h3>
                </div>
                <div className="flex bg-surface-container rounded-lg p-1 gap-1">
                  {[
                    { id: 'unlimited', label: 'Unlimited' },
                    { id: 'limited', label: 'Limited' },
                  ].map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, barcode_expiry_type: type.id })}
                      className={`px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition-all ${
                        formData.barcode_expiry_type === type.id 
                          ? 'bg-surface-container-lowest text-primary shadow-sm' 
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {formData.barcode_expiry_type === 'limited' && (
                <div className="flex flex-col md:flex-row gap-4 items-end animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="flex-1 w-full">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-2 ml-1">Batas Waktu Kedaluwarsa</label>
                    <input
                      required
                      type="datetime-local"
                      className="input-modern"
                      value={formData.expires_at}
                      onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                    />
                  </div>
                  <p className="text-[10px] text-outline-variant/70 italic pb-4">
                    Setelah waktu ini, Barcode tidak dapat dipindai oleh pelamar.
                  </p>
                </div>
              )}
              
              {formData.barcode_expiry_type === 'unlimited' && (
                <p className="text-[11px] text-primary/60 font-medium italic">
                  Barcode ini akan aktif selamanya selama status kampanye tetap "Active".
                </p>
              )}
            </div>
          </form>
        </div>

        {/* Footer Actions */}
        <div className="px-8 py-5 border-t border-outline-variant/10 bg-surface-container-lowest flex gap-4 rounded-b-3xl">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-surface-container text-on-surface-variant font-bold py-3.5 rounded-2xl text-sm hover:bg-surface-container-high transition-all active:scale-95"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="campaign-form"
            disabled={isSubmitting}
            className="flex-[2] bg-primary hover:bg-primary-dim text-on-primary font-bold py-3.5 rounded-xl text-sm shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Generating Token...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm">rocket_launch</span>
                Initialize Campaign
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
