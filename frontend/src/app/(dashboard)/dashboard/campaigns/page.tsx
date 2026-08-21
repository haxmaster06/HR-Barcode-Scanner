'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Swal from 'sweetalert2';
import QuestionBuilder from '@/components/dashboard/QuestionBuilder';
import CampaignCreateModal from '@/components/dashboard/CampaignCreateModal';
import CampaignEditModal from '@/components/dashboard/CampaignEditModal';
import { QRCodeCanvas } from 'qrcode.react';

interface Campaign {
  id: number;
  title: string;
  department: string;
  token: string;
  applicants_count: number;
  status: string;
  priority: string;
  launched_at: string;
  location: string;
  seniority?: string;
  target_salary?: string;
  description?: string;
  min_education_id?: number;
  min_education?: { id: number; name: string };
  barcode_expiry_type?: string;
  expires_at?: string;
  closed_at?: string;
  is_scoring_enabled?: boolean;
}

function CampaignList() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copyToast, setCopyToast] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const itemsPerPage = 7; // keep it 7 or 8 so less scrolling

  const fetchCampaigns = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns`, {
        headers: { 'Accept': 'application/json' }
      });
      const result = await response.json();
      if (result.status === 'success') {
        setCampaigns(result.data);
        if (result.data.length > 0 && !selectedCampaign) {
          setSelectedCampaign(result.data[0]);
        }
      }
    } catch (error) {
      console.error('Gagal mengambil data kampanye:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle ?create=true query param
  const searchParams = useSearchParams();
  
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setIsCreateModalOpen(true);
      // Remove query param natively to guarantee URL update and prevent auto-open on refresh
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  // Copy toast auto-dismiss
  useEffect(() => {
    if (copyToast) {
      const t = setTimeout(() => setCopyToast(false), 2000);
      return () => clearTimeout(t);
    }
  }, [copyToast]);
  
  // Reset pagination when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  // Prevent background scroll when builder modal is open
  useEffect(() => {
    if (isBuilderOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isBuilderOpen]);

  const handleDelete = async (id: number) => {
    const result = await Swal.fire({
      title: 'Hapus Kampanye?',
      text: 'Semua data pelamar dan kuesioner yang terkait juga akan terhapus secara permanen.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal'
    });

    if (!result.isConfirmed) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns/${id}`, {
        method: 'DELETE',
        headers: { 'Accept': 'application/json' }
      });
      if (response.ok) {
        setCampaigns(prev => prev.filter(c => c.id !== id));
        setSelectedIds(prev => prev.filter(item => item !== id));
        if (selectedCampaign?.id === id) {
          setSelectedCampaign(null);
        }
        Swal.fire('Terhapus!', 'Kampanye berhasil dihapus.', 'success');
      }
    } catch (error) {
      console.error('Gagal menghapus kampanye:', error);
      Swal.fire('Gagal!', 'Terjadi kesalahan saat menghapus kampanye.', 'error');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;

    const result = await Swal.fire({
      title: `Hapus ${selectedIds.length} Kampanye?`,
      text: 'Data yang dipilih akan terhapus permanen beserta seluruh data terkait di dalamnya.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: `Ya, Hapus ${selectedIds.length} Data!`,
      cancelButtonText: 'Batal'
    });

    if (!result.isConfirmed) return;

    setIsDeletingBulk(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns-bulk-delete`, {
        method: 'POST',
        headers: { 
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ids: selectedIds })
      });

      if (response.ok) {
        setCampaigns(prev => prev.filter(c => !selectedIds.includes(c.id)));
        if (selectedCampaign && selectedIds.includes(selectedCampaign.id)) {
          setSelectedCampaign(null);
        }
        setSelectedIds([]);
        Swal.fire('Terhapus!', `${selectedIds.length} kampanye berhasil dihapus.`, 'success');
      } else {
        throw new Error('Gagal menghapus data massal');
      }
    } catch (error) {
      console.error('Bulk delete error:', error);
      Swal.fire('Gagal!', 'Terjadi kesalahan saat menghapus data massal.', 'error');
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCampaigns.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCampaigns.map(c => c.id));
    }
  };

  const toggleSelection = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleEditCampaign = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = (updatedData: any) => {
    const updatedCampaign = { ...selectedCampaign, ...updatedData } as Campaign;
    setCampaigns(prev => prev.map(c => c.id === updatedCampaign.id ? updatedCampaign : c));
    setSelectedCampaign(updatedCampaign);
  };

  const handleToggleScoring = async (campaign: Campaign) => {
    const newValue = !campaign.is_scoring_enabled;
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns/${campaign.id}`, {
        method: 'PUT',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_scoring_enabled: newValue })
      });
      const result = await response.json();
      if (result.status === 'success') {
        const updatedCampaign = { ...campaign, is_scoring_enabled: newValue };
        setCampaigns(prev => prev.map(c => c.id === campaign.id ? updatedCampaign : c));
        if (selectedCampaign?.id === campaign.id) {
          setSelectedCampaign(updatedCampaign);
        }
        Swal.fire({
          title: newValue ? 'Scoring Diaktifkan' : 'Scoring Dinonaktifkan',
          text: newValue ? 'Sistem akan menghitung skor untuk pelamar baru.' : 'Sistem tidak akan menghitung skor untuk kampanye ini.',
          icon: 'success',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000
        });
      }
    } catch (error) {
      console.error('Gagal mengubah status scoring:', error);
      Swal.fire('Gagal!', 'Terjadi kesalahan saat mengubah status scoring.', 'error');
    }
  };

  // Filtered campaigns
  const filteredCampaigns = campaigns.filter(c => {
    const matchSearch = searchQuery.trim() === '' || 
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.department.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || c.priority === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalPages = Math.ceil(filteredCampaigns.length / itemsPerPage);
  const paginatedCampaigns = filteredCampaigns.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-rose-50 text-rose-600 ring-rose-200';
      case 'medium': return 'bg-amber-50 text-amber-600 ring-amber-200';
      default: return 'bg-surface-container-low text-on-surface-variant ring-slate-200';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div>
          <div className="h-8 bg-surface-container-high rounded-lg w-48 mb-2"></div>
          <div className="h-4 bg-surface-container rounded-lg w-64"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-surface-container-lowest rounded-xl w-full"></div>
            ))}
          </div>
          <div className="bg-surface-container-lowest rounded-2xl h-[500px]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-extrabold text-on-surface tracking-tight mb-1">Kampanye Rekrutmen</h1>
          <p className="text-on-surface-variant text-sm">Kelola dan pantau seluruh talent pipeline premium Anda.</p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dim text-white rounded-xl text-sm font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all w-fit"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          Buat Kampanye
        </button>
      </header>

      {/* Filter Strip */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant text-lg">search</span>
          <input 
            type="text"
            placeholder="Cari kampanye..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl text-sm py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all placeholder:text-outline-variant"
          />
        </div>
        <div className="flex bg-surface-container rounded-xl p-1 gap-0.5">
          {[
            { value: 'all', label: 'Semua' },
            { value: 'high', label: 'High' },
            { value: 'medium', label: 'Medium' },
            { value: 'low', label: 'Low' },
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => setStatusFilter(opt.value)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                statusFilter === opt.value ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-outline-variant hover:text-on-surface-variant'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <button
            onClick={handleBulkDelete}
            disabled={isDeletingBulk}
            className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold ring-1 ring-rose-200 hover:bg-rose-100 transition-all animate-in fade-in slide-in-from-left-2"
          >
            <span className="material-symbols-outlined text-sm">auto_delete</span>
            Hapus Seleksi ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Campaign List */}
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/15 flex flex-col h-[calc(100vh-14rem)] max-h-[800px]">
          {/* Sticky Table Header */}
          <div className="grid grid-cols-12 px-5 py-3 border-b border-outline-variant/15 bg-white/95 backdrop-blur-md rounded-t-2xl items-center sticky top-0 z-10 gap-x-2">
            <div className="col-span-12 md:col-span-5 flex items-center gap-3">
              <button 
                onClick={toggleSelectAll}
                className={`w-5 h-5 rounded border transition-all flex items-center justify-center ${
                  selectedIds.length === filteredCampaigns.length && filteredCampaigns.length > 0
                    ? 'bg-primary border-primary'
                    : 'bg-surface-container-lowest border-outline-variant/25 hover:border-primary/50'
                }`}
              >
                {selectedIds.length === filteredCampaigns.length && filteredCampaigns.length > 0 && (
                  <span className="material-symbols-outlined text-white text-[14px]">check</span>
                )}
                {selectedIds.length > 0 && selectedIds.length < filteredCampaigns.length && (
                  <div className="w-2.5 h-0.5 bg-primary rounded-full"></div>
                )}
              </button>
              <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant">Kampanye</div>
            </div>
            <div className="hidden md:block col-span-3 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant">Tanggal Rilis</div>
            <div className="hidden md:block col-span-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant text-center">Pelamar</div>
            <div className="hidden md:block col-span-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-outline-variant text-right pr-2">Prioritas</div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {paginatedCampaigns.map((camp) => (
              <div
                key={camp.id}
                onClick={() => setSelectedCampaign(camp)}
                className={`grid grid-cols-12 px-4 py-3.5 items-center rounded-xl cursor-pointer transition-all duration-200 group ${
                  selectedCampaign?.id === camp.id
                    ? 'bg-primary/10 ring-1 ring-primary/20 shadow-sm'
                    : 'hover:bg-surface-container-low'
                }`}
              >
                <div className="col-span-12 md:col-span-5 flex items-center gap-3">
                  <button 
                    onClick={(e) => toggleSelection(e, camp.id)}
                    className={`w-5 h-5 rounded border transition-all flex items-center justify-center shrink-0 ${
                      selectedIds.includes(camp.id)
                        ? 'bg-primary border-primary'
                        : 'bg-surface-container-lowest border-outline-variant/25 group-hover:border-primary/50'
                    }`}
                  >
                    {selectedIds.includes(camp.id) && (
                      <span className="material-symbols-outlined text-white text-[14px]">check</span>
                    )}
                  </button>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    selectedCampaign?.id === camp.id ? 'bg-primary/15' : 'bg-surface-container group-hover:bg-primary/10'
                  } transition-colors`}>
                    <span className={`material-symbols-outlined text-lg ${
                      selectedCampaign?.id === camp.id ? 'text-primary' : 'text-outline-variant group-hover:text-primary/70'
                    } transition-colors`}>campaign</span>
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate ${
                      selectedCampaign?.id === camp.id ? 'text-primary' : 'text-on-surface group-hover:text-primary'
                    } transition-colors`}>{camp.title}</p>
                    <p className="text-[11px] text-outline-variant truncate">{camp.department} • {camp.location || '-'}</p>
                  </div>
                </div>
                <div className="hidden md:block col-span-3 text-xs text-on-surface-variant">
                  {new Date(camp.launched_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
                <div className="hidden md:flex col-span-2 items-center justify-center gap-2">
                  <span className="text-sm font-bold text-primary">{camp.applicants_count || 0}</span>
                  <div className="w-12 h-1.5 bg-primary/15 rounded-full overflow-hidden">
                    <div className="bg-primary h-full transition-all duration-1000 rounded-full" style={{ width: `${Math.min(100, ((camp.applicants_count || 0) / 100) * 100)}%` }}></div>
                  </div>
                </div>
                <div className="hidden md:flex col-span-2 justify-end pr-1">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase ring-1 ring-inset ${getPriorityStyle(camp.priority)}`}>
                    {camp.priority}
                  </span>
                </div>
              </div>
            ))}

            {paginatedCampaigns.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <span className="material-symbols-outlined text-4xl text-outline-variant/70 mb-3">campaign</span>
                <p className="text-outline-variant text-sm font-medium">Tidak ada kampanye ditemukan.</p>
                <button onClick={() => setIsCreateModalOpen(true)} className="text-primary text-xs font-bold mt-2 hover:underline">Buat Kampanye Baru</button>
              </div>
            )}
          </div>
          
          {/* Pagination Controls */}
          <div className="px-5 py-3 border-t border-outline-variant/15 flex items-center justify-between bg-surface-container-low/50 rounded-b-2xl">
            <span className="text-xs font-semibold text-on-surface-variant">
              Halaman {filteredCampaigns.length === 0 ? 0 : currentPage} dari {totalPages}
            </span>
            <div className="flex gap-1.5">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1 || filteredCampaigns.length === 0}
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-surface-container-lowest border border-outline-variant/25 text-on-surface-variant hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Laman Sebelumnya"
              >
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || filteredCampaigns.length === 0}
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-surface-container-lowest border border-outline-variant/25 text-on-surface-variant hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Laman Berikutnya"
              >
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: QR & Details */}
        <div className="lg:col-span-1">
          {selectedCampaign ? (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/15 sticky top-20 overflow-hidden">
              {/* Panel Header */}
              <div className="bg-gradient-to-r from-primary/10 to-blue-50 px-5 py-3.5 flex items-center justify-between border-b border-primary/15">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-primary">Detail Kampanye</span>
                <span className="material-symbols-outlined text-primary/70 text-sm">info</span>
              </div>

              <div className="p-5 space-y-5">
                {/* QR Code */}
                <div className="flex flex-col items-center">
                  <div className="w-full aspect-square bg-surface-container-lowest rounded-xl border border-outline-variant/25 flex items-center justify-center p-4 shadow-inner max-w-[220px] mx-auto">
                    <QRCodeCanvas
                      value={`${process.env.NEXT_PUBLIC_APPLICANT_URL || (typeof window !== 'undefined' ? window.location.origin : '')}/${selectedCampaign.token}?ref=qr`}
                      size={200}
                      bgColor={"#ffffff"}
                      fgColor={"#1e293b"}
                      level={"H"}
                      includeMargin={true}
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      imageSettings={{
                        src: "/logo-hbm-bulat.png",
                        x: undefined,
                        y: undefined,
                        height: 50,
                        width: 50,
                        excavate: false,
                      }}
                    />
                  </div>
                </div>

                {/* Campaign Info */}
                <div className="text-center">
                  <p className="font-bold text-on-surface text-base">{selectedCampaign.title}</p>
                  <p className="text-[11px] text-outline-variant mt-0.5">{selectedCampaign.department} • {selectedCampaign.location || '-'}</p>
                </div>

                {/* Link Box */}
                <div className="bg-surface-container-low p-3 rounded-xl border border-outline-variant/25 flex items-center gap-2">
                  <span className="material-symbols-outlined text-outline-variant text-sm flex-shrink-0">link</span>
                  <span className="text-[11px] truncate font-medium text-primary flex-1">
                    {`${process.env.NEXT_PUBLIC_APPLICANT_URL?.replace(/^https?:\/\//, '') || (typeof window !== 'undefined' ? window.location.host : '')}/${selectedCampaign.token}`}
                  </span>
                  <button 
                    onClick={() => {
                      const baseUrl = process.env.NEXT_PUBLIC_APPLICANT_URL || (typeof window !== 'undefined' ? window.location.origin : '');
                      const url = `${baseUrl}/${selectedCampaign.token}`;
                      if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(url).then(() => setCopyToast(true));
                      } else {
                        // Fallback for non-HTTPS (HTTP)
                        const textArea = document.createElement("textarea");
                        textArea.value = url;
                        document.body.appendChild(textArea);
                        textArea.select();
                        try {
                          document.execCommand('copy');
                          setCopyToast(true);
                        } catch (err) {
                          console.error('Gagal menyalin teks', err);
                        }
                        document.body.removeChild(textArea);
                      }
                    }}
                    className="p-1.5 hover:bg-primary/10 rounded-lg transition-colors flex-shrink-0"
                    title="Salin tautan"
                  >
                    <span className="material-symbols-outlined text-sm text-on-surface-variant">{copyToast ? 'check' : 'content_copy'}</span>
                  </button>
                </div>

                {/* Stats Mini */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-primary/10 rounded-xl p-3 text-center">
                    <p className="text-lg font-extrabold text-primary">{selectedCampaign.applicants_count}</p>
                    <p className="text-[10px] font-bold text-primary/70 uppercase tracking-wider">Pelamar</p>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-3 text-center">
                    <p className="text-lg font-extrabold text-emerald-700 capitalize">{selectedCampaign.status}</p>
                    <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Status</p>
                  </div>
                </div>

                {/* Expiry Status Area */}
                <div className="flex flex-col gap-2">
                  <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                    selectedCampaign.barcode_expiry_type === 'limited' 
                      ? (selectedCampaign.expires_at && new Date(selectedCampaign.expires_at) < new Date() 
                          ? 'bg-rose-50 border-rose-100 text-rose-700' 
                          : 'bg-amber-50 border-amber-100 text-amber-700')
                      : 'bg-surface-container-low border-outline-variant/15 text-on-surface-variant'
                  }`}>
                    <span className="material-symbols-outlined text-[20px]">
                      {selectedCampaign.barcode_expiry_type === 'limited' ? 'timer' : 'all_inclusive'}
                    </span>
                    <div className="flex-1">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Masa Berlaku Barcode</p>
                      <p className="text-xs font-bold">
                        {selectedCampaign.barcode_expiry_type === 'limited' 
                          ? (selectedCampaign.expires_at 
                              ? (new Date(selectedCampaign.expires_at) < new Date() 
                                  ? 'Sudah Kedaluwarsa' 
                                  : `Hingga ${new Date(selectedCampaign.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`)
                              : 'Tidak Diatur')
                          : 'Selamanya (Unlimited)'}
                      </p>
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                    selectedCampaign.closed_at && new Date(selectedCampaign.closed_at) < new Date()
                      ? 'bg-rose-50 border-rose-100 text-rose-700'
                      : 'bg-surface-container-low border-outline-variant/15 text-on-surface-variant'
                  }`}>
                    <span className="material-symbols-outlined text-[20px]">
                      event
                    </span>
                    <div className="flex-1">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Batas Akhir Lamaran</p>
                      <p className="text-xs font-bold">
                        {selectedCampaign.closed_at 
                          ? new Date(selectedCampaign.closed_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                          : 'Tanpa Batas'}
                      </p>
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                    selectedCampaign.is_scoring_enabled !== false
                      ? 'bg-primary/5 border-primary/15 text-primary'
                      : 'bg-surface-container-low border-outline-variant/15 text-outline-variant opacity-60'
                  }`}>
                    <span className="material-symbols-outlined text-[20px]">
                      {selectedCampaign.is_scoring_enabled !== false ? 'analytics' : 'do_not_disturb_on'}
                    </span>
                    <div className="flex-1">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Status Kalkulasi Skor</p>
                      <p className="text-xs font-bold">
                        {selectedCampaign.is_scoring_enabled !== false ? 'Aktif (Scored)' : 'Nonaktif (No Score)'}
                      </p>
                    </div>
                    <button 
                      onClick={() => handleToggleScoring(selectedCampaign)}
                      className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        selectedCampaign.is_scoring_enabled !== false ? 'bg-primary' : 'bg-surface-container-high'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-surface-container-lowest shadow ring-0 transition duration-200 ease-in-out ${
                          selectedCampaign.is_scoring_enabled !== false ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      const canvas = document.querySelector('canvas');
                      if (canvas) {
                        const url = canvas.toDataURL('image/png');
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `QR-${selectedCampaign.token}.png`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                      }
                    }}
                    className="w-full bg-gradient-to-r from-primary to-primary-dim text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm shadow-md shadow-primary/20 hover:shadow-lg active:scale-[0.98] transition-all"
                  >
                    <span className="material-symbols-outlined text-sm">download</span>
                    Unduh QR Code
                  </button>
                  <button
                    onClick={() => setIsBuilderOpen(true)}
                    className="w-full bg-slate-800 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm hover:bg-slate-700 active:scale-[0.98] transition-all"
                  >
                    <span className="material-symbols-outlined text-sm">quiz</span>
                    Atur Kuesioner
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditCampaign(selectedCampaign)}
                      className="flex-1 bg-surface-container text-on-surface-variant font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs hover:bg-surface-container-high active:scale-[0.98] transition-all"
                    >
                      <span className="material-symbols-outlined text-sm">edit</span>
                      Edit Kampanye
                    </button>
                    <button
                      onClick={() => handleDelete(selectedCampaign.id)}
                      className="bg-rose-50 text-rose-600 font-bold py-2.5 px-4 rounded-xl flex items-center justify-center hover:bg-rose-100 active:scale-[0.98] transition-all"
                      title="Hapus Kampanye"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant/25 p-10 text-center sticky top-20">
              <span className="material-symbols-outlined text-4xl text-outline-variant/70 block mb-3">touch_app</span>
              <p className="text-outline-variant text-sm font-medium">Pilih kampanye untuk melihat detail dan QR Code.</p>
            </div>
          )}
        </div>
      </div>

      {/* Copy Toast */}
      {copyToast && (
        <div className="fixed bottom-6 max-md:bottom-24 right-6 z-50 bg-slate-800 text-white px-5 py-3 rounded-xl shadow-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-bottom-4 duration-300">
          <span className="material-symbols-outlined text-emerald-400 text-lg">check_circle</span>
          Tautan berhasil disalin!
        </div>
      )}

      {/* Questionnaire Builder Modal */}
      {isBuilderOpen && selectedCampaign && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-10">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            onClick={() => setIsBuilderOpen(false)}
          ></div>
          <div className="relative w-full max-w-5xl max-h-[90vh] bg-surface-container-lowest rounded-2xl shadow-2xl flex flex-col overflow-hidden ring-1 ring-slate-200">
            <header className="px-6 py-4 border-b border-outline-variant/15 flex items-center justify-between shrink-0 bg-white/80 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-xl">quiz</span>
                </div>
                <div>
                  <h2 className="text-lg font-bold font-headline text-on-surface">{selectedCampaign.title}</h2>
                  <p className="text-xs text-outline-variant">Konfigurasi Kuesioner & Logika Rekrutmen</p>
                </div>
              </div>
              <button 
                onClick={() => setIsBuilderOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-surface-container transition-colors flex items-center justify-center text-outline-variant"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </header>
            
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <QuestionBuilder 
                resourceId={selectedCampaign.id} 
                resourceType="campaign" 
                resourceScoringEnabled={selectedCampaign.is_scoring_enabled !== false}
              />
            </div>
          </div>
        </div>
      )}

      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          fetchCampaigns();
        }}
      />

      <CampaignEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={handleEditSuccess}
        campaign={selectedCampaign}
      />
    </div>
  );
}

export default function KampanyePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-on-surface-variant">Memuat kampanye...</div>}>
      <CampaignList />
    </Suspense>
  );
}
