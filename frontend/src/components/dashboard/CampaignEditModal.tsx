'use client';

import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import SmartAutocomplete from '@/components/dashboard/shared/SmartAutocomplete';

interface CampaignEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedCampaign: any) => void;
  campaign: any;
}

export default function CampaignEditModal({ isOpen, onClose, onSuccess, campaign }: CampaignEditModalProps) {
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
    status: 'active',
    priority: 'medium',
    barcode_expiry_type: 'unlimited',
    expires_at: '',
    closed_at: '',
    min_education_id: '' as string | number,
    is_scoring_enabled: true,
  });

  // Fetch existing locations for datalist suggestions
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

  // Prevent background scroll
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

  // Pre-fill form when modal opens or campaign changes
  useEffect(() => {
    if (isOpen && campaign) {
      const priorityMap: Record<string, string> = { low: 'low', medium: 'medium', high: 'high' };

      setFormData({
        title: campaign.title || '',
        department: campaign.department || '',
        location: campaign.location || '',
        seniority: campaign.seniority || 'Mid-Level',
        target_salary: campaign.target_salary || '',
        description: campaign.description || '',
        status: campaign.status || 'active',
        priority: priorityMap[campaign.priority] || 'medium',
        barcode_expiry_type: campaign.barcode_expiry_type || 'unlimited',
        expires_at: campaign.expires_at ? campaign.expires_at.slice(0, 16) : '',
        closed_at: campaign.closed_at ? campaign.closed_at.slice(0, 10) : '',
        min_education_id: campaign.min_education_id || '',
        is_scoring_enabled: campaign.is_scoring_enabled !== false,
      });
      setEducationName(campaign.min_education?.name || '');
    }
  }, [isOpen, campaign]);

  if (!isOpen || !campaign) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Confirmation warning when changing status to closed
    if (formData.status === 'closed' && campaign.status !== 'closed') {
      const confirm = await Swal.fire({
        title: 'Tutup Kampanye?',
        html: `<p class="text-sm text-slate-600">Mengubah status ke <strong>"Closed"</strong> akan menutup akses lamaran bagi pelamar. Pelamar yang mengakses link ini akan melihat pesan <em>"Lowongan sudah ditutup"</em>.</p>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#e11d48',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, Tutup Kampanye',
        cancelButtonText: 'Batal',
      });
      if (!confirm.isConfirmed) return;
    }

    // Confirmation warning when changing status to paused
    if (formData.status === 'paused' && campaign.status !== 'paused') {
      const confirm = await Swal.fire({
        title: 'Tangguhkan Kampanye?',
        html: `<p class="text-sm text-slate-600">Mengubah status ke <strong>"Paused"</strong> akan menangguhkan sementara akses lamaran bagi pelamar.</p>`,
        icon: 'info',
        showCancelButton: true,
        confirmButtonColor: '#f59e0b',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, Tangguhkan',
        cancelButtonText: 'Batal',
      });
      if (!confirm.isConfirmed) return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        closed_at: formData.closed_at.trim() === '' ? null : formData.closed_at.trim(),
        expires_at: formData.barcode_expiry_type === 'unlimited' ? null : (formData.expires_at.trim() === '' ? null : formData.expires_at.trim()),
        min_education_id: formData.min_education_id === '' ? null : formData.min_education_id,
      };

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns/${campaign.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok && result.status === 'success') {
        Swal.fire({
          title: 'Berhasil!',
          text: 'Konfigurasi kampanye berhasil diperbarui.',
          icon: 'success',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
        });
        onSuccess(result.data);
        onClose();
      } else {
        const errorMsg = result.message || 'Gagal memperbarui kampanye.';
        Swal.fire('Gagal!', errorMsg, 'error');
      }
    } catch (error) {
      console.error('Error updating campaign:', error);
      Swal.fire('Gagal!', 'Terjadi kesalahan jaringan.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center px-3 sm:p-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal Container */}
      <div className="relative w-full max-w-4xl bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-2xl border border-outline-variant/20 flex flex-col max-h-[80dvh] max-h-[80vh] sm:max-h-[90vh] mb-[60px] sm:mb-0 animate-in fade-in slide-in-from-bottom sm:zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 sm:px-8 sm:py-6 border-b border-outline-variant/10 shrink-0">
          <div>
            <h2 className="text-xl sm:text-2xl font-headline font-extrabold text-on-background tracking-tight">Edit Kampanye</h2>
            <p className="text-on-surface-variant text-xs sm:text-sm mt-0.5 sm:mt-1">Perbarui konfigurasi kampanye rekrutmen ini.</p>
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
        <div className="overflow-y-auto px-4 py-3 sm:px-8 sm:py-6 custom-scrollbar flex-1 min-h-0">
          <form id="campaign-edit-form" onSubmit={handleSubmit} className="space-y-3 sm:space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-6">
              {/* Title */}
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

              {/* Department */}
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

              {/* Location */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-1 sm:mb-2 ml-1">Location *</label>
                <input
                  required
                  type="text"
                  list="edit-location-suggestions"
                  placeholder="e.g. Remote / Jakarta"
                  className="w-full bg-surface-container-low border-none rounded-xl px-3 py-2.5 sm:px-4 sm:py-3.5 text-xs sm:text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
                <datalist id="edit-location-suggestions">
                  {existingLocations.map((loc, idx) => (
                    <option key={idx} value={loc} />
                  ))}
                </datalist>
              </div>

              {/* Seniority */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-1 sm:mb-2 ml-1">Seniority Level</label>
                <select
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium"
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

              {/* Pendidikan Minimal */}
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
                />
              </div>

              {/* Target Salary */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-1 sm:mb-2 ml-1">Target Salary (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Rp 20M - 30M"
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                  value={formData.target_salary}
                  onChange={(e) => setFormData({ ...formData, target_salary: e.target.value })}
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-1 sm:mb-2 ml-1">Status Kampanye</label>
                <select
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="active">Active — Menerima Lamaran</option>
                  <option value="paused">Paused — Ditangguhkan Sementara</option>
                  <option value="closed">Closed — Ditutup Permanen</option>
                </select>
                {formData.status === 'closed' && campaign.status !== 'closed' && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1.5 ml-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px]">warning</span>
                    Pelamar tidak akan bisa mendaftar lagi setelah status diubah ke Closed.
                  </p>
                )}
              </div>

              {/* Priority */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-1 sm:mb-2 ml-1">Prioritas</label>
                <select
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High — Urgent</option>
                </select>
              </div>

              {/* Batas Akhir Lamaran */}
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-1 sm:mb-2 ml-1">Batas Akhir Lamaran (Job Deadline)</label>
                <input
                  type="date"
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                  value={formData.closed_at}
                  onChange={(e) => setFormData({ ...formData, closed_at: e.target.value })}
                />
                <p className="text-[10px] text-outline-variant/70 italic mt-1 ml-1">Kosongkan jika lowongan ini tidak memiliki batas waktu (Selamanya).</p>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-1 sm:mb-2 ml-1">Internal Description / Notes</label>
              <textarea
                rows={2}
                placeholder="Outline specific requirements or campaign goals..."
                className="w-full bg-surface-container-low border-none rounded-xl px-3 py-2.5 sm:px-4 sm:py-3.5 text-xs sm:text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium resize-none"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Scoring Toggle */}
            <div className={`p-3 sm:p-5 rounded-2xl border flex items-center justify-between transition-all ${
              formData.is_scoring_enabled
                ? 'bg-indigo-50/50 border-indigo-100'
                : 'bg-slate-50 border-slate-100'
            }`}>
              <div className="flex items-center gap-3">
                <span className={`material-symbols-outlined text-xl ${formData.is_scoring_enabled ? 'text-indigo-600' : 'text-slate-400'}`}>
                  {formData.is_scoring_enabled ? 'analytics' : 'do_not_disturb_on'}
                </span>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-on-surface">Kalkulasi Skor Otomatis</p>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    {formData.is_scoring_enabled ? 'Aktif — Skor akan dihitung untuk setiap pelamar baru.' : 'Nonaktif — Pelamar tidak akan dinilai otomatis.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, is_scoring_enabled: !formData.is_scoring_enabled })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  formData.is_scoring_enabled ? 'bg-indigo-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    formData.is_scoring_enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Barcode Expiry Configuration */}
            <div className="bg-primary/5 p-4 sm:p-6 rounded-2xl border border-primary/10 space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary text-[20px]">timer</span>
                  <h3 className="text-xs sm:text-sm font-bold text-on-surface">Konfigurasi Masa Berlaku Barcode</h3>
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
                          ? 'bg-white text-primary shadow-sm'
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
                      className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium"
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
                  Barcode ini akan aktif selamanya selama status kampanye tetap &quot;Active&quot;.
                </p>
              )}
            </div>
          </form>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 sm:px-8 sm:py-5 border-t border-outline-variant/10 bg-surface-container-lowest flex gap-3 sm:gap-4 rounded-b-3xl shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-surface-container text-on-surface-variant font-bold py-2.5 sm:py-3.5 rounded-2xl text-xs sm:text-sm hover:bg-surface-container-high transition-all active:scale-95"
          >
            Batal
          </button>
          <button
            type="submit"
            form="campaign-edit-form"
            disabled={isSubmitting}
            className="flex-[2] signature-texture-cta text-on-primary font-bold py-2.5 sm:py-3.5 rounded-2xl text-xs sm:text-sm shadow-xl hover:shadow-primary/20 transition-all active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Menyimpan...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm">save</span>
                Simpan Perubahan
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
