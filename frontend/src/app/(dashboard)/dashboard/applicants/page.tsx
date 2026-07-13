'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Popover, PopoverButton, PopoverPanel, Dialog, DialogPanel, DialogBackdrop } from '@headlessui/react';
import clsx from 'clsx';
import { getApplicantsChannel } from '@/lib/echo';
import ApplicantFilterFields, { APPLICANT_FILTER_DEFAULTS, APPLICANT_FILTER_LABELS, type ApplicantFilterValues } from '@/components/dashboard/applicants/ApplicantFilterFields';

// Status disimpan sebagai kode di state; tampilkan label ramah di chip filter.
const STATUS_CHIP_LABELS: Record<string, string> = {
  pending: 'Baru / Pending',
  interviewing: 'Interview',
  qualified: 'Diterima',
  rejected: 'Ditolak',
};

interface Applicant {
  id: number;
  name: string;
  email: string;
  phone: string;
  score: number;
  is_scoring_enabled: boolean;
  status: string;
  created_at?: string;
  campaign?: {
    title: string;
    priority?: string;
    is_scoring_enabled?: boolean;
  };
  metadata?: {
    education: string;
    experience_years: string;
    integrity_warnings: number;
    score_breakdown: {
      education: number;
      experience: number;
      document_completeness: number;
      certificate_portfolio: number;
    }
  };
  executive_summary?: string;
  avatar?: string;
  current_job_title?: string;
  education?: string;
  experience_years?: string;
  position_target?: string;
  address?: string;
  birth_place?: string;
  birth_date?: string;
  graduation_major?: string;
  photo_ktp?: string;
  photo_self?: string;
  document_cv?: string;
  document_ijazah?: string;
  document_sertifikat?: string[];
  gender?: string;
  document_transcript?: string;
  portfolio_url?: string;
  github_url?: string;
  document_portfolio?: string;
  file_urls?: {
    photo_ktp?: string;
    photo_self?: string;
    document_cv?: string;
    document_ijazah?: string;
    document_transcript?: string;
    document_portfolio?: string;
    document_sertifikat?: string[];
    dynamic?: Record<string, string>;
  };
  answers?: {
    id: number;
    answer: string;
    score: number;
    question?: {
      id: number;
      question: string;
      type: string;
      parent_id?: number | null;
    };
  }[];
}

function PelamarContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialSearch = searchParams?.get('search') || '';
  const initialCampaign = searchParams?.get('campaign') || 'Semua Posisi';
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [scoreFilter, setScoreFilter] = useState('Semua Skor');
  const [expFilter, setExpFilter] = useState('Semua Pengalaman');
  const [campaignFilter, setCampaignFilter] = useState(initialCampaign);
  const [priorityFilter, setPriorityFilter] = useState('Semua Prioritas');
  const [statusFilter, setStatusFilter] = useState('Semua Status');
  const [eduFilter, setEduFilter] = useState('Semua Pendidikan');
  const [dateFilter, setDateFilter] = useState('Semua Waktu');
  
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [allCampaigns, setAllCampaigns] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationData, setPaginationData] = useState<{
    total: number;
    last_page: number;
    per_page: number;
  } | null>(null);
  
  const [isAnswersModalOpen, setIsAnswersModalOpen] = useState(false);
  const [isBiodataModalOpen, setIsBiodataModalOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false); // detail sebagai overlay di HP
  const [filterSheetOpen, setFilterSheetOpen] = useState(false); // bottom-sheet filter di HP
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [barAnimation, setBarAnimation] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [editSaving, setEditSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // Sorting state
  const [sortColumn, setSortColumn] = useState<'name' | 'email' | 'score' | 'status' | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const handleSort = (column: 'name' | 'email' | 'score' | 'status') => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection(column === 'score' ? 'desc' : 'asc');
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortColumn !== column) return <span className="material-symbols-outlined text-[14px] text-outline-variant/30 group-hover:text-primary/40 transition-colors">unfold_more</span>;
    return <span className={`material-symbols-outlined text-[14px] text-primary transition-transform ${sortDirection === 'desc' ? 'rotate-180' : ''}`}>arrow_upward</span>;
  };

  // Auto-dismiss toast
  useEffect(() => {
    if (statusToast) {
      const t = setTimeout(() => setStatusToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [statusToast]);

  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const [ktpUrl, setKtpUrl] = useState<string | null>(null);
  const [scoringUpdating, setScoringUpdating] = useState<boolean>(false);

  const handleToggleScoring = async (applicantId: number, isEnabled: boolean) => {
    setScoringUpdating(true);
    try {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/${applicantId}/toggle-scoring`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_scoring_enabled: isEnabled }),
      });
      const result = await res.json();
      if (res.ok && result.status === 'success') {
        const updated = result.applicant;
        setApplicants(prev => prev.map(a => a.id === applicantId ? { ...a, is_scoring_enabled: updated.is_scoring_enabled, score: updated.score, metadata: updated.metadata } : a));
        if (selectedApplicant && selectedApplicant.id === applicantId) {
          setSelectedApplicant(prev => prev ? { ...prev, is_scoring_enabled: updated.is_scoring_enabled, score: updated.score, metadata: updated.metadata } : null);
        }
        setStatusToast({ 
          message: updated.is_scoring_enabled ? 'Scoring berhasil diaktifkan.' : 'Scoring berhasil dinonaktifkan.', 
          type: 'success' 
        });
      } else {
        setStatusToast({ message: 'Gagal mengubah status scoring.', type: 'error' });
      }
    } catch {
      setStatusToast({ message: 'Koneksi gagal.', type: 'error' });
    } finally {
      setScoringUpdating(false);
    }
  };

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    const loadKtp = async () => {
      if (!selectedApplicant?.photo_ktp) {
        setKtpUrl(null);
        return;
      }

      try {
        const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/${selectedApplicant.id}/ktp-image`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (res.ok) {
          const blob = await res.blob();
          if (active) {
            objectUrl = URL.createObjectURL(blob);
            setKtpUrl(objectUrl);
          }
        } else {
          if (active) setKtpUrl(null);
        }
      } catch (err) {
        console.error('Failed to load KTP image:', err);
        if (active) setKtpUrl(null);
      }
    };

    loadKtp();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [selectedApplicant?.id, selectedApplicant?.photo_ktp]);

  useEffect(() => {
    if (selectedId) {
      setSelectedApplicant(prev => {
        if (prev && prev.id === selectedId) {
          return prev;
        }
        const found = applicants.find(a => a.id === selectedId);
        if (found) {
          return found;
        }
        return null; // Clear previous applicant immediately to prevent stale data display
      });
    } else {
      setSelectedApplicant(null);
    }
  }, [selectedId, applicants]);

  // Fetch applicant if not found in local list (e.g. from notification)
  useEffect(() => {
    if (selectedId && !selectedApplicant) {
      const found = applicants.find(a => a.id === selectedId);
      if (found) {
        setSelectedApplicant(found);
      } else {
        const fetchApplicant = async () => {
          try {
            const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/${selectedId}`, {
              headers: { 
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
              }
            });
            const result = await res.json();
            if (result.status === 'success') {
              setSelectedApplicant(result.data);
            }
          } catch (err) {
            console.error('Failed to fetch focused applicant:', err);
          }
        };
        fetchApplicant();
      }
    }
  }, [selectedId, selectedApplicant, applicants]);

  // Hidrasi detail lengkap bila objek terpilih belum lengkap. Pelamar yang baru
  // masuk via realtime hanya membawa data ringkas (tanpa relasi `answers` &
  // `file_urls`), sehingga modal Review Jawaban / dokumen bisa kosong. Ambil
  // detail penuh dari API begitu pelamar seperti itu dipilih.
  useEffect(() => {
    if (!selectedId || !selectedApplicant || selectedApplicant.id !== selectedId) return;
    const incomplete = !selectedApplicant.file_urls || !Array.isArray(selectedApplicant.answers);
    if (!incomplete) return;

    let active = true;
    (async () => {
      try {
        const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/${selectedId}`, {
          headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        const result = await res.json();
        if (active && result.status === 'success') {
          setSelectedApplicant((prev) => (prev && prev.id === selectedId ? result.data : prev));
        }
      } catch (err) {
        console.error('Failed to hydrate applicant detail:', err);
      }
    })();
    return () => { active = false; };
  }, [selectedApplicant?.id, selectedId]);

  // React to URL Search Param changes (from TopNav or Dashboard Links)
  useEffect(() => {
    const q = searchParams?.get('search');
    if (q !== null && q !== undefined) setSearchQuery(q);
    
    const c = searchParams?.get('campaign');
    if (c !== null && c !== undefined) setCampaignFilter(c);

    const targetId = searchParams?.get('id');
    if (targetId) {
      setSelectedId(parseInt(targetId, 10));
      setIsBiodataModalOpen(true);
    }
  }, [searchParams]);

  const handleCloseBiodata = () => {
    setIsBiodataModalOpen(false);
    setSelectedId(null);
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.delete('id');
    const queryString = params.toString();
    router.push(`/dashboard/applicants${queryString ? `?${queryString}` : ''}`, { scroll: false });
  };


  // Trigger animation when selection changes
  useEffect(() => {
    setBarAnimation(false);
    const timer = setTimeout(() => setBarAnimation(true), 100);
    return () => clearTimeout(timer);
  }, [selectedId]);

  useEffect(() => {
    // Fetch active campaigns for filter dropdown
    const fetchCampaigns = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns`);
        if (res.ok) {
          const json = await res.json();
          const items = json.data || [];
          setAllCampaigns(items.map((c: any) => c.title));
        }
      } catch (err) {
        console.error('Failed to fetch campaigns for filter:', err);
      }
    };
    fetchCampaigns();
  }, []);

  // Realtime: listen for new applicants via Reverb WebSocket
  useEffect(() => {
    const channel = getApplicantsChannel();
    if (!channel) return;

    const handleApplicantApplied = (data: any) => {
      if (data?.applicant) {
        setApplicants(prev => {
          if (prev.some(a => a.id === data.applicant.id)) return prev;
          return [data.applicant, ...prev];
        });
      }
    };

    channel.listen('.applicant.applied', handleApplicantApplied);

    return () => {
      channel.stopListening('.applicant.applied', handleApplicantApplied);
    };
  }, []);

  const fetchApplicants = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(page));
      if (searchQuery) params.append('search', searchQuery);
      if (campaignFilter !== 'Semua Posisi') params.append('campaign', campaignFilter);
      if (statusFilter !== 'Semua Status') params.append('status', statusFilter);
      if (scoreFilter !== 'Semua Skor') params.append('score_range', scoreFilter);
      if (priorityFilter !== 'Semua Prioritas') params.append('priority', priorityFilter);
      if (eduFilter !== 'Semua Pendidikan') params.append('education', eduFilter);
      if (expFilter !== 'Semua Pengalaman') params.append('experience', expFilter);
      if (dateFilter !== 'Semua Waktu') params.append('date_filter', dateFilter);
      
      if (sortColumn) {
        params.append('sort_by', sortColumn);
        params.append('order', sortDirection);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants?${params.toString()}`, {
        headers: { 'Accept': 'application/json' }
      });
      const result = await response.json();
      
      // Laravel pagination returns data in result.data
      const data = result.data || [];
      setApplicants(data);
      setPaginationData({
        total: result.total,
        last_page: result.last_page,
        per_page: result.per_page
      });
      setCurrentPage(result.current_page);

      if (data.length > 0 && !selectedId) {
        const focusId = searchParams?.get('focus');
        if (focusId) {
          setSelectedId(parseInt(focusId, 10));
        } else {
          setSelectedId(data[0].id);
        }
      }
    } catch (error) {
      console.error('Gagal mengambil data pelamar:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, campaignFilter, statusFilter, scoreFilter, priorityFilter, eduFilter, expFilter, dateFilter, sortColumn, sortDirection, searchParams, selectedId]);

  // Initial fetch and fetch on filter change
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchApplicants(1);
    }, 300); // Debounce search/filter changes
    return () => clearTimeout(timer);
  }, [searchQuery, campaignFilter, statusFilter, scoreFilter, priorityFilter, eduFilter, expFilter, dateFilter]);

  // Fetch when page or sort changes (instantly)
  useEffect(() => {
    fetchApplicants(currentPage);
  }, [sortColumn, sortDirection]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchApplicants(page);
  };

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name ? name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'XX';
  };

  // Format ISO date to readable Indonesian format
  const formatDate = (dateStr: string | undefined | null): string => {
    if (!dateStr || dateStr === '-') return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch { return dateStr; }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setCampaignFilter('Semua Posisi');
    setStatusFilter('Semua Status');
    setScoreFilter('Semua Skor');
    setPriorityFilter('Semua Prioritas');
    setEduFilter('Semua Pendidikan');
    setExpFilter('Semua Pengalaman');
    setDateFilter('Semua Waktu');
    setCurrentPage(1);
    // fetchApplicants(1) will be triggered by useEffect
  };

  if (loading && applicants.length === 0) {
    return (
      <div className="pt-4 flex flex-col gap-8 lg:flex-row animate-pulse">
        <section className="flex-1 space-y-6">
          <div className="h-20 bg-surface-container-high rounded-2xl w-full"></div>
          <div className="grid gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-surface-container-low rounded-xl w-full"></div>
            ))}
          </div>
        </section>
        <aside className="w-full lg:w-[400px]">
          <div className="h-[600px] bg-surface-container-low rounded-3xl w-full"></div>
        </aside>
      </div>
    );
  }

  // Helper: Status badge styling
  const getStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('review') || s.includes('diterima') || s.includes('accepted'))
      return { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200' };
    if (s.includes('shortlist') || s.includes('interview'))
      return { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', border: 'border-blue-200' };
    if (s.includes('pending') || s.includes('menunggu'))
      return { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', border: 'border-amber-200' };
    if (s.includes('reject') || s.includes('ditolak') || s.includes('gagal'))
      return { bg: 'bg-red-50', text: 'text-red-600', dot: 'bg-red-500', border: 'border-red-200' };
    if (s.includes('new') || s.includes('baru') || s.includes('submitted'))
      return { bg: 'bg-violet-50', text: 'text-violet-700', dot: 'bg-violet-500', border: 'border-violet-200' };
    return { bg: 'bg-surface-container-low', text: 'text-on-surface-variant', dot: 'bg-outline-variant', border: 'border-outline-variant/25' };
  };

  // Helper: Score color gradient
  const getScoreColor = (score: number) => {
    if (score >= 80) return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', ring: 'ring-emerald-500' };
    if (score >= 60) return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', ring: 'ring-blue-500' };
    if (score >= 40) return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', ring: 'ring-amber-500' };
    return { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200', ring: 'ring-red-500' };
  };

  // --- Filter ringkas: nilai, setter, dan daftar chip aktif ---
  const filterValues: ApplicantFilterValues = {
    status: statusFilter,
    score: scoreFilter,
    campaign: campaignFilter,
    priority: priorityFilter,
    education: eduFilter,
    experience: expFilter,
    date: dateFilter,
  };
  const filterSetters: Record<keyof ApplicantFilterValues, (v: string) => void> = {
    status: setStatusFilter,
    score: setScoreFilter,
    campaign: setCampaignFilter,
    priority: setPriorityFilter,
    education: setEduFilter,
    experience: setExpFilter,
    date: setDateFilter,
  };
  const handleFilterChange = (key: keyof ApplicantFilterValues, value: string) => filterSetters[key](value);
  const activeFilterKeys = (Object.keys(filterValues) as (keyof ApplicantFilterValues)[]).filter(
    (k) => filterValues[k] !== APPLICANT_FILTER_DEFAULTS[k]
  );

  return (
    <main className="min-h-screen">

      {/* Dynamic Styling for Print & Transitions */}
      <style jsx global>{`
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          .print-break-avoid { break-inside: avoid !important; }
          @page { size: auto; margin: 15mm; }
          header, nav, aside:not(.print-only) { display: none !important; }
        }
        .scale-up-center {
          animation: scale-up-center 0.4s cubic-bezier(0.390, 0.575, 0.565, 1.000) both;
        }
        @keyframes scale-up-center {
          0% { transform: scale(0.95); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes bar-fill {
          from { width: 0%; }
        }
        .bar-animate {
          animation: bar-fill 1.2s cubic-bezier(0.23, 1, 0.32, 1) forwards;
        }
        @keyframes score-pop {
          0% { transform: scale(0.6); opacity: 0; }
          60% { transform: scale(1.08); }
          100% { transform: scale(1); opacity: 1; }
        }
        .score-pop { animation: score-pop 0.6s cubic-bezier(0.23, 1, 0.32, 1) both; }
      `}</style>

      {!isBiodataModalOpen ? (
        <div className="pt-4 flex flex-col gap-4 lg:flex-row lg:gap-6 lg:h-[calc(100dvh-6rem)] animate-in fade-in duration-500">
          {/* Main List Section — di desktop scroll mandiri agar detail tetap terlihat */}
          <section className="flex-1 space-y-4 min-w-0 lg:h-full lg:overflow-y-auto lg:pr-1">
            
            {/* Stats Header Bar */}
            <div className="flex items-center gap-3 no-print overflow-x-auto pb-2 -mx-2 px-2 scrollbar-hide sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0">
              <div className="flex items-center gap-2 bg-primary/5 border border-primary/10 rounded-xl px-4 py-2.5 shrink-0 sm:shrink">
                <span className="material-symbols-outlined text-primary text-[20px]">group</span>
                <div>
                  <p className="text-[9px] font-bold text-primary/60 uppercase tracking-widest leading-none">Total Pelamar</p>
                  <p className="text-lg font-black text-primary leading-tight">{paginationData?.total || applicants.length}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5 shrink-0 sm:shrink">
                <span className="material-symbols-outlined text-emerald-600 text-[20px]">trending_up</span>
                <div>
                  <p className="text-[9px] font-bold text-emerald-600/60 uppercase tracking-widest leading-none">Avg Skor</p>
                  <p className="text-lg font-black text-emerald-700 leading-tight">
                    {applicants.length > 0 ? Math.round(applicants.reduce((a, b) => a + b.score, 0) / applicants.length) : 0}%
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-violet-50 border border-violet-100 rounded-xl px-4 py-2.5 shrink-0 sm:shrink">
                <span className="material-symbols-outlined text-violet-600 text-[20px]">workspace_premium</span>
                <div>
                  <p className="text-[9px] font-bold text-violet-600/60 uppercase tracking-widest leading-none">High Skor</p>
                  <p className="text-lg font-black text-violet-700 leading-tight">
                    {applicants.filter(a => a.score >= 80).length}
                  </p>
                </div>
              </div>
            </div>

            {/* Filter Toolbar (ringkas) */}
            <div className="bg-surface-container-lowest p-3 sm:p-4 rounded-2xl ambient-shadow border border-outline-variant/15 no-print space-y-3">
              <div className="flex items-center gap-2">
                {/* Search — selalu terlihat */}
                <div className="relative flex-1 min-w-0">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant/50 text-[18px]">search</span>
                  <input
                    type="text"
                    placeholder="Cari nama atau email…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant/10 rounded-xl text-sm py-2.5 pl-10 pr-3 focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all placeholder:text-outline-variant/40 shadow-sm"
                  />
                </div>

                {/* Tombol Filter — Desktop: Popover */}
                <Popover className="relative hidden lg:block shrink-0">
                  <PopoverButton className="flex items-center gap-2 h-[42px] px-4 rounded-xl text-sm font-bold border border-outline-variant/20 bg-surface-container-low text-on-surface-variant hover:text-primary hover:border-primary/30 transition-all shadow-sm focus:outline-none data-[open]:border-primary/40 data-[open]:text-primary">
                    <span className="material-symbols-outlined text-[18px]">tune</span>
                    Filter
                    {activeFilterKeys.length > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-black">{activeFilterKeys.length}</span>
                    )}
                  </PopoverButton>
                  <PopoverPanel anchor="bottom end" className="z-30 mt-2 w-[520px] max-w-[90vw] rounded-2xl border border-outline-variant/15 bg-surface-container-lowest p-5 shadow-xl">
                    <ApplicantFilterFields values={filterValues} onChange={handleFilterChange} campaigns={allCampaigns} columns={2} />
                    <div className="flex justify-end mt-4">
                      <button onClick={resetFilters} className="flex items-center gap-2 text-[11px] font-bold text-outline-variant hover:text-primary transition-colors">
                        <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                        Reset semua filter
                      </button>
                    </div>
                  </PopoverPanel>
                </Popover>

                {/* Tombol Filter — Mobile: buka bottom-sheet */}
                <button
                  onClick={() => setFilterSheetOpen(true)}
                  className="lg:hidden shrink-0 relative flex items-center gap-2 h-[42px] px-4 rounded-xl text-sm font-bold border border-outline-variant/20 bg-surface-container-low text-on-surface-variant shadow-sm active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">tune</span>
                  <span className="hidden sm:inline">Filter</span>
                  {activeFilterKeys.length > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-black">{activeFilterKeys.length}</span>
                  )}
                </button>
              </div>

              {/* Chip filter aktif */}
              {activeFilterKeys.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {activeFilterKeys.map(k => (
                    <span key={k} className="inline-flex items-center gap-1.5 max-w-full pl-2.5 pr-1 py-1 rounded-full bg-primary/8 border border-primary/15 text-primary text-[11px] font-semibold">
                      <span className="opacity-60">{APPLICANT_FILTER_LABELS[k]}:</span>
                      <span className="truncate max-w-[130px]">{k === 'status' ? (STATUS_CHIP_LABELS[filterValues[k]] ?? filterValues[k]) : filterValues[k]}</span>
                      <button
                        onClick={() => handleFilterChange(k, APPLICANT_FILTER_DEFAULTS[k])}
                        className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-primary/15 transition-colors"
                        aria-label={`Hapus filter ${APPLICANT_FILTER_LABELS[k]}`}
                      >
                        <span className="material-symbols-outlined text-[13px]">close</span>
                      </button>
                    </span>
                  ))}
                  <button onClick={resetFilters} className="text-[11px] font-bold text-outline-variant hover:text-primary transition-colors underline underline-offset-2">
                    Reset semua
                  </button>
                </div>
              )}
            </div>

            {/* Bottom-sheet filter (Mobile) */}
            <Dialog open={filterSheetOpen} onClose={() => setFilterSheetOpen(false)} className="relative z-50 lg:hidden">
              <DialogBackdrop className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
              <div className="fixed inset-x-0 bottom-0 flex justify-center">
                <DialogPanel className="w-full max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-surface-container-lowest p-5 pb-8 shadow-2xl animate-in slide-in-from-bottom duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-black text-on-surface">Filter Pelamar</h3>
                    <button onClick={() => setFilterSheetOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high text-on-surface-variant">
                      <span className="material-symbols-outlined text-[20px]">close</span>
                    </button>
                  </div>
                  <ApplicantFilterFields values={filterValues} onChange={handleFilterChange} campaigns={allCampaigns} columns={1} />
                  <div className="flex gap-2 mt-6">
                    <button onClick={resetFilters} className="flex-1 h-11 rounded-xl text-sm font-bold border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high transition-colors flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                      Reset
                    </button>
                    <button onClick={() => setFilterSheetOpen(false)} className="flex-1 h-11 rounded-xl text-sm font-black bg-primary text-on-primary shadow-md active:scale-95 transition-transform">
                      Terapkan
                    </button>
                  </div>
                </DialogPanel>
              </div>
            </Dialog>

            {/* Applicants Table */}
            <div className="bg-surface-container-lowest rounded-2xl ambient-shadow border border-outline-variant/15 flex flex-col">
              {/* Sticky Header */}
              <div className="grid grid-cols-12 px-6 py-3 bg-surface-container-lowest/95 backdrop-blur-md border-b border-primary/10 items-center sticky top-0 z-20">
                <div className="col-span-1 flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={applicants.length > 0 && applicants.every(a => selectedIds.has(a.id))}
                    onChange={(e) => {
                      setSelectedIds(prev => {
                        const next = new Set(prev);
                        applicants.forEach(a => e.target.checked ? next.add(a.id) : next.delete(a.id));
                        return next;
                      });
                    }}
                    className="w-3.5 h-3.5 rounded accent-primary cursor-pointer"
                  />
                </div>
                <div onClick={() => handleSort('name')} className="col-span-11 md:col-span-4 text-[9px] font-extrabold uppercase tracking-[0.15em] text-primary/70 flex items-center gap-1 cursor-pointer select-none group hover:text-primary transition-colors">
                  Pelamar <SortIcon column="name" />
                </div>
                <div onClick={() => handleSort('email')} className="hidden md:flex col-span-3 text-[9px] font-extrabold uppercase tracking-[0.15em] text-primary/70 items-center gap-1 cursor-pointer select-none group hover:text-primary transition-colors">
                  Kontak <SortIcon column="email" />
                </div>
                <div onClick={() => handleSort('score')} className="hidden md:flex col-span-2 text-[9px] font-extrabold uppercase tracking-[0.15em] text-primary/70 items-center gap-1 justify-center cursor-pointer select-none group hover:text-primary transition-colors">
                  Skor <SortIcon column="score" />
                </div>
                <div onClick={() => handleSort('status')} className="hidden md:flex col-span-2 text-[9px] font-extrabold uppercase tracking-[0.15em] text-primary/70 items-center gap-1 justify-end cursor-pointer select-none group hover:text-primary transition-colors">
                  Status <SortIcon column="status" />
                </div>
              </div>
              
              {/* Scrollable Body */}
              <div className="p-1.5 space-y-0.5">
                {applicants.map((app) => {
                  const statusStyle = getStatusBadge(app.status);
                  const scoreStyle = getScoreColor(app.score);
                  return (
                    <div 
                      key={app.id}
                      onClick={() => { setSelectedId(app.id); setMobileDetailOpen(true); }}
                      className={`grid grid-cols-12 px-4 py-3 items-center rounded-xl cursor-pointer transition-all duration-200 group ${
                        selectedId === app.id 
                          ? 'bg-primary/[0.06] ring-1 ring-primary/20 shadow-sm' 
                          : selectedIds.has(app.id)
                            ? 'bg-red-50/50 ring-1 ring-red-200/40'
                            : 'hover:bg-surface-container-high/40'
                      }`}
                    >
                      <div className="col-span-1 flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(app.id)}
                          onClick={e => e.stopPropagation()}
                          onChange={() => {
                            setSelectedIds(prev => {
                              const next = new Set(prev);
                              next.has(app.id) ? next.delete(app.id) : next.add(app.id);
                              return next;
                            });
                          }}
                          className="w-3.5 h-3.5 rounded accent-primary cursor-pointer"
                        />
                      </div>
                      <div className="col-span-11 md:col-span-4">
                        <div className="font-semibold text-sm text-on-surface truncate">{app.name}</div>
                        <div className="text-[10px] text-outline-variant font-medium truncate flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px] text-outline-variant/50">work</span>
                          {app.campaign?.title || 'General'}
                        </div>
                      </div>
                      <div className="hidden md:block col-span-3 truncate min-w-0">
                        <div className="text-[11px] text-on-surface-variant font-medium truncate">{app.email}</div>
                        <div className="text-[10px] text-outline-variant/60 font-medium truncate">{app.phone || '-'}</div>
                      </div>
                      <div className="hidden md:block col-span-2 text-center">
                        {app.campaign?.is_scoring_enabled !== false && app.is_scoring_enabled !== false ? (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-black border ${scoreStyle.bg} ${scoreStyle.text} ${scoreStyle.border}`}>
                            {app.score}%
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-outline-variant/40" title="Scoring Dinonaktifkan">N/A</span>
                        )}
                      </div>
                      <div className="hidden md:block col-span-2 text-right">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-extrabold uppercase border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot} shrink-0`}></span>
                          {app.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {applicants.length === 0 && (
                  <div className="py-16 text-center">
                    <span className="material-symbols-outlined text-4xl text-outline-variant/30 mb-3 block">search_off</span>
                    <p className="text-on-surface-variant text-sm font-medium">Tidak ditemukan pelamar dengan kriteria tersebut.</p>
                    <p className="text-outline-variant text-xs mt-1">Coba ubah filter atau kata kunci pencarian.</p>
                  </div>
                )}
              </div>

              {/* Pagination Controls */}
              {paginationData && paginationData.last_page > 1 && (
                <div className="px-6 py-3 border-t border-outline-variant/10 bg-surface-container-lowest/50 flex items-center justify-between no-print">
                  <div className="text-[10px] font-bold text-outline-variant uppercase tracking-widest">
                    Menampilkan {(currentPage - 1) * paginationData.per_page + 1} - {Math.min(currentPage * paginationData.per_page, paginationData.total)} dari {paginationData.total} Pelamar
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      disabled={currentPage === 1}
                      onClick={() => handlePageChange(currentPage - 1)}
                      className="p-1 px-2 rounded-lg hover:bg-surface-container-high disabled:opacity-30 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    
                    {[...Array(paginationData.last_page)].map((_, i) => {
                      const pageNum = i + 1;
                      // Logic to show only some page numbers if there are too many
                      if (
                        paginationData.last_page > 7 && 
                        pageNum !== 1 && 
                        pageNum !== paginationData.last_page && 
                        Math.abs(pageNum - currentPage) > 1
                      ) {
                        if (Math.abs(pageNum - currentPage) === 2) return <span key={pageNum} className="px-1 text-outline-variant">...</span>;
                        return null;
                      }
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`w-7 h-7 flex items-center justify-center rounded-lg text-[11px] font-bold transition-all ${
                            currentPage === pageNum 
                              ? 'bg-primary text-white shadow-sm ring-2 ring-primary/20' 
                              : 'hover:bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button 
                      disabled={currentPage === paginationData.last_page}
                      onClick={() => handlePageChange(currentPage + 1)}
                      className="p-1 px-2 rounded-lg hover:bg-surface-container-high disabled:opacity-30 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Bulk Action Bar */}
              {selectedIds.size > 0 && (
                <div className="flex items-center justify-between px-6 py-3 bg-red-50 border-t border-red-200/50 animate-in slide-in-from-bottom duration-200">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-red-500">check_box</span>
                    <span className="text-[11px] font-bold text-red-700">{selectedIds.size} pelamar dipilih</span>
                    <button
                      onClick={() => setSelectedIds(new Set())}
                      className="text-[10px] font-medium text-red-400 hover:text-red-600 underline ml-1"
                    >
                      Batal pilih
                    </button>
                  </div>
                  <button
                    disabled={bulkDeleting}
                    onClick={async () => {
                      if (!window.confirm(`Hapus ${selectedIds.size} pelamar yang dipilih? Tindakan ini tidak dapat dibatalkan.`)) return;
                      setBulkDeleting(true);
                      try {
                        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/bulk-delete`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                          body: JSON.stringify({ ids: Array.from(selectedIds) }),
                        });
                        if (res.ok) {
                          setApplicants(prev => prev.filter(a => !selectedIds.has(a.id)));
                          if (selectedId && selectedIds.has(selectedId)) setSelectedId(null);
                          setStatusToast({ message: `${selectedIds.size} pelamar berhasil dihapus.`, type: 'success' });
                          setSelectedIds(new Set());
                        } else {
                          setStatusToast({ message: 'Gagal menghapus data.', type: 'error' });
                        }
                      } catch {
                        setStatusToast({ message: 'Koneksi gagal.', type: 'error' });
                      } finally {
                        setBulkDeleting(false);
                      }
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-500 text-white text-[10px] font-black uppercase tracking-wider rounded-lg hover:bg-red-600 active:scale-95 transition-all shadow-sm disabled:opacity-60"
                  >
                    {bulkDeleting ? (
                      <><span className="material-symbols-outlined text-[14px] animate-spin">progress_activity</span> Menghapus...</>
                    ) : (
                      <><span className="material-symbols-outlined text-[14px]">delete_sweep</span> Hapus Terpilih</>
                    )}
                  </button>
                </div>
              )}


            </div>
          </section>

          {/* Right Preview Panel — desktop: kolom sticky; mobile: overlay layar penuh */}
          <aside
            id="applicant-detail-pane"
            className={clsx(
              'shrink-0 print:hidden',
              'lg:w-[380px] lg:h-full lg:overflow-y-auto lg:block lg:static lg:z-auto lg:bg-transparent lg:p-0',
              mobileDetailOpen && selectedApplicant
                ? 'max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:bg-surface max-lg:overflow-y-auto max-lg:p-4'
                : 'max-lg:hidden'
            )}
          >
            {/* Tombol kembali (hanya overlay mobile) */}
            <button
              onClick={() => setMobileDetailOpen(false)}
              className="lg:hidden sticky top-0 z-10 mb-3 flex items-center gap-1.5 text-sm font-bold text-on-surface-variant bg-surface/85 backdrop-blur px-3 py-2 rounded-xl border border-outline-variant/15"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              Kembali ke daftar
            </button>
            {selectedApplicant ? (
              <div key={selectedApplicant.id} className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/15 scale-up-center overflow-hidden">
                
                {/* Profile Header Image/Banner (Top Position) */}
                {selectedApplicant.photo_self ? (
                  <div 
                    className="w-full h-80 relative cursor-zoom-in overflow-hidden group border-b border-outline-variant/15 bg-slate-950 flex items-center justify-center" 
                    onClick={() => setLightboxImage(selectedApplicant.file_urls?.photo_self ?? null)}
                  >
                    {/* Blurred background image to fill the card width beautifully */}
                    <img 
                      src={selectedApplicant.file_urls?.photo_self} 
                      className="absolute inset-0 w-full h-full object-cover blur-lg opacity-40 scale-110 pointer-events-none"
                      alt="" 
                    />
                    
                    {/* Main uncropped photo in the center */}
                    <img 
                      src={selectedApplicant.file_urls?.photo_self} 
                      className="relative max-h-full max-w-full object-contain z-10 transition-transform duration-500 group-hover:scale-[1.02]" 
                      alt="Foto Pelamar" 
                    />
                    
                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-white z-20">
                      <span className="material-symbols-outlined text-3xl font-light">zoom_in</span>
                      <span className="text-[10px] font-black uppercase tracking-wider">Perbesar Foto</span>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-32 bg-gradient-to-br from-primary to-primary-dim flex items-center justify-center relative border-b border-outline-variant/15">
                    <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white font-black text-2xl shadow-lg">
                      {getInitials(selectedApplicant.name)}
                    </div>
                  </div>
                )}

                {/* Profile Info Details under the Banner */}
                <div className="px-5 py-5 flex flex-col items-center text-center border-b border-outline-variant/10 bg-surface-container-low/50">
                  <div className="min-w-0 w-full">
                    <h4 className="text-lg font-black text-on-surface tracking-tight leading-tight truncate">{selectedApplicant.name}</h4>
                    <p className="text-[10px] font-bold text-primary mt-1 uppercase tracking-widest truncate">{selectedApplicant.campaign?.title || 'General'}</p>
                  </div>
                  <div className="mt-3">
                    {(() => { const st = getStatusBadge(selectedApplicant.status); return (
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[9px] font-extrabold uppercase border ${st.bg} ${st.text} ${st.border}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`}></span>
                        {selectedApplicant.status}
                      </span>
                    ); })()}
                  </div>
                </div>

                <div className="px-5 pb-5 space-y-3.5">
                  {/* Quick Info Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { icon: 'mail', label: 'Email', value: selectedApplicant.email },
                      { icon: 'call', label: 'Telepon', value: selectedApplicant.phone || '-' },
                      { icon: 'wc', label: 'Gender', value: selectedApplicant.gender === 'male' ? 'Laki-laki' : selectedApplicant.gender === 'female' ? 'Perempuan' : '-' },
                      { icon: 'school', label: 'Pendidikan', value: (selectedApplicant.education || selectedApplicant.metadata?.education || '-') },
                      { 
                        icon: 'work_history', 
                        label: 'Pengalaman', 
                        value: (() => {
                          const exp = selectedApplicant.experience_years || selectedApplicant.metadata?.experience_years || '0';
                          return exp === 'fresh-graduate' || exp === '0' ? 'Fresh Graduate' : `${exp} Tahun`;
                        })()
                      },
                      { icon: 'badge', label: 'Posisi Terakhir', value: selectedApplicant.current_job_title || '-' },
                      { icon: 'location_on', label: 'Domisili', value: selectedApplicant.address || '-', colSpan: 2 },
                      ...(selectedApplicant.portfolio_url ? [{ icon: 'link', label: 'Portfolio URL', value: selectedApplicant.portfolio_url, isUrl: true, colSpan: 2 }] : []),
                      ...(selectedApplicant.github_url ? [{ icon: 'code', label: 'GitHub URL', value: selectedApplicant.github_url, isUrl: true, colSpan: 2 }] : []),
                    ].map((item, i) => (
                      <div key={i} className={`px-2.5 py-2 rounded-lg bg-surface-container-low/50 border border-outline-variant/8 ${(item as any).colSpan === 2 ? 'col-span-2' : ''}`}>
                        <div className="flex items-center gap-1 mb-0.5">
                          <span className="material-symbols-outlined text-[11px] text-outline-variant/60">{item.icon}</span>
                          <p className="text-[7px] font-bold text-outline-variant/70 uppercase tracking-widest">{item.label}</p>
                        </div>
                        {(item as any).isUrl ? (
                          <a href={item.value} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-primary hover:underline truncate block" title={item.value}>{item.value}</a>
                        ) : (
                          <p className="text-[10px] font-semibold text-on-surface truncate" title={item.value}>{item.value}</p>
                        )}
                      </div>
                    ))}
                  </div>


                  {/* Score Section */}
                  <div className="bg-surface-container-low/40 p-4 rounded-xl border border-outline-variant/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-primary">analytics</span>
                        <span className="text-[10px] font-bold text-on-surface uppercase tracking-wider">Kalkulasi Skor</span>
                      </div>
                      <button
                        disabled={scoringUpdating}
                        onClick={() => handleToggleScoring(selectedApplicant.id, !selectedApplicant.is_scoring_enabled)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          selectedApplicant.is_scoring_enabled !== false ? 'bg-primary' : 'bg-outline-variant/40'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-surface-container-lowest shadow ring-0 transition duration-200 ease-in-out ${
                            selectedApplicant.is_scoring_enabled !== false ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {selectedApplicant.is_scoring_enabled !== false ? (
                      <div className="bg-gradient-to-br from-surface-container-low to-surface-container-lowest p-3 rounded-lg border border-outline-variant/10">
                        <div className="flex justify-between items-center mb-3">
                          <p className="text-[8px] font-bold text-outline-variant uppercase tracking-widest">Skor Kandidat</p>
                          <span className={`text-2xl font-black ${getScoreColor(selectedApplicant.score).text} score-pop`}>
                            {selectedApplicant.score}<span className="text-sm">%</span>
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {[
                            { label: 'Education', val: selectedApplicant.metadata?.score_breakdown?.education || 0, gradient: 'from-violet-500 to-purple-600' },
                            { label: 'Experience', val: selectedApplicant.metadata?.score_breakdown?.experience || 0, gradient: 'from-emerald-500 to-teal-600' },
                            { label: 'Documents', val: selectedApplicant.metadata?.score_breakdown?.document_completeness || 0, gradient: 'from-primary to-primary-dim' },
                            { label: 'Cert. & Portfolio', val: selectedApplicant.metadata?.score_breakdown?.certificate_portfolio || 0, gradient: 'from-amber-500 to-orange-600' },
                          ].map((s, i) => (
                            <div key={i}>
                              <div className="flex justify-between text-[9px] font-bold mb-1">
                                <span className="text-on-surface-variant uppercase tracking-wide">{s.label}</span>
                                <span className="text-on-surface font-black">{s.val}<span className="text-outline-variant/50 font-medium"> PTS</span></span>
                              </div>
                              <div className="h-2 w-full bg-surface-container-high/80 rounded-full overflow-hidden">
                                <div 
                                  className={`bg-gradient-to-r ${s.gradient} h-full rounded-full transition-all ease-out ${barAnimation ? 'bar-animate' : ''}`}
                                  style={{ width: barAnimation ? `${Math.min(s.val, 100)}%` : '0%' }}
                                ></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-surface-container-low border border-outline-variant/20 rounded-lg text-center">
                        <span className="material-symbols-outlined text-outline-variant text-lg mb-1 block">leaderboard_off</span>
                        <p className="text-[10px] text-on-surface-variant font-semibold">Skor dinonaktifkan untuk pelamar ini</p>
                      </div>
                    )}
                  </div>

                  {/* Documents & Photos Section */}
                  <div>
                    <p className="text-[8px] font-bold text-outline-variant uppercase tracking-widest mb-2 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[11px]">folder_open</span>
                      Dokumen & Foto
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { key: 'photo_ktp', label: 'Foto KTP', icon: 'badge', isImage: true },
                        { key: 'photo_self', label: 'Foto Diri', icon: 'person', isImage: true },
                        { key: 'document_cv', label: 'CV', icon: 'description', isImage: false },
                        { key: 'document_ijazah', label: 'Ijazah', icon: 'school', isImage: false },
                        { key: 'document_transcript', label: 'Transkrip', icon: 'receipt_long', isImage: false },
                        { key: 'document_portfolio', label: 'Portfolio', icon: 'folder_special', isImage: false },
                      ].map((doc) => {
                        const fileValue = (selectedApplicant as any)[doc.key];
                        const hasFile = !!fileValue;
                        let storageUrl = (selectedApplicant.file_urls as any)?.[doc.key];
                        if (doc.key === 'photo_ktp' && ktpUrl) {
                          storageUrl = ktpUrl;
                        }
                        
                        return (
                          <div
                            key={doc.key}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all ${
                              hasFile 
                                ? 'bg-surface-container-low/50 border-outline-variant/8 hover:border-primary/20 cursor-pointer group' 
                                : 'bg-surface-container-low/20 border-outline-variant/5 opacity-40'
                            }`}
                          >
                            <span className={`material-symbols-outlined text-[14px] ${hasFile ? 'text-primary/60' : 'text-outline-variant/30'}`}>{doc.icon}</span>
                            <span className="text-[9px] font-semibold text-on-surface-variant flex-1 truncate">{doc.label}</span>
                            {hasFile && (
                              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                {doc.isImage ? (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); setLightboxImage(storageUrl); }}
                                    className="w-5 h-5 rounded flex items-center justify-center hover:bg-primary/10 text-primary/50 hover:text-primary"
                                    title="Lihat"
                                  >
                                    <span className="material-symbols-outlined text-[11px]">visibility</span>
                                  </button>
                                ) : null}
                                <a
                                  href={doc.key === 'photo_ktp' ? (ktpUrl || undefined) : storageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => {
                                    if (doc.key === 'photo_ktp' && !ktpUrl) {
                                      e.preventDefault();
                                      alert('Foto KTP sedang diproses, mohon tunggu...');
                                    } else {
                                      e.stopPropagation();
                                    }
                                  }}
                                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-primary/10 text-primary/50 hover:text-primary"
                                  title="Download"
                                >
                                  <span className="material-symbols-outlined text-[11px]">download</span>
                                </a>
                              </div>
                            )}
                            {!hasFile && <span className="text-[7px] text-outline-variant/40 font-medium">—</span>}
                          </div>
                        );
                      })}

                      {/* Sertifikat — rendered separately because it's an array of multiple files */}
                      {(() => {
                        const certs = selectedApplicant.document_sertifikat;
                        const hasCerts = Array.isArray(certs) && certs.length > 0;

                        if (hasCerts) {
                          return certs.map((_certPath: string, idx: number) => (
                            <div
                              key={`cert-${idx}`}
                              className="flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all bg-surface-container-low/50 border-outline-variant/8 hover:border-primary/20 cursor-pointer group"
                            >
                              <span className="material-symbols-outlined text-[14px] text-primary/60">workspace_premium</span>
                              <span className="text-[9px] font-semibold text-on-surface-variant flex-1 truncate">Sertifikat {idx + 1}</span>
                              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <a
                                  href={selectedApplicant.file_urls?.document_sertifikat?.[idx]}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-primary/10 text-primary/50 hover:text-primary"
                                  title={`Download Sertifikat ${idx + 1}`}
                                >
                                  <span className="material-symbols-outlined text-[11px]">download</span>
                                </a>
                              </div>
                            </div>
                          ));
                        }

                        return (
                          <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all bg-surface-container-low/20 border-outline-variant/5 opacity-40">
                            <span className="material-symbols-outlined text-[14px] text-outline-variant/30">workspace_premium</span>
                            <span className="text-[9px] font-semibold text-on-surface-variant flex-1 truncate">Sertifikat</span>
                            <span className="text-[7px] text-outline-variant/40 font-medium">—</span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Status Action Buttons */}
                  <div>
                    <p className="text-[9px] font-bold text-outline-variant uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[13px]">swap_horiz</span>
                      Ubah Status
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Interview', value: 'interviewing', icon: 'groups', bg: 'bg-blue-50 hover:bg-blue-100', text: 'text-blue-700', border: 'border-blue-200', confirmMsg: '' },
                        { label: 'Diterima', value: 'qualified', icon: 'check_circle', bg: 'bg-emerald-50 hover:bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200', confirmMsg: '' },
                        { label: 'Tolak', value: 'rejected', icon: 'cancel', bg: 'bg-red-50 hover:bg-red-100', text: 'text-red-600', border: 'border-red-200', confirmMsg: `Yakin ingin menolak ${selectedApplicant.name}? PERINGATAN: Dokumen KTP akan dihapus secara permanen dari sistem.` },
                      ].map((action) => (
                        <button
                          key={action.value}
                          disabled={selectedApplicant.status === action.value || statusUpdating !== null}
                          onClick={async () => {
                            // Confirm for reject
                            if (action.confirmMsg && !window.confirm(action.confirmMsg)) return;

                            setStatusUpdating(action.value);
                            try {
                              const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/${selectedApplicant.id}/status`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                                body: JSON.stringify({ status: action.value }),
                              });
                              if (res.ok) {
                                setApplicants(prev => prev.map(a => a.id === selectedApplicant.id ? { ...a, status: action.value } : a));
                                
                                const labelMap: Record<string, string> = { interviewing: 'Interview', qualified: 'Diterima', rejected: 'Ditolak' };
                                setStatusToast({ message: `Status diubah ke "${labelMap[action.value]}"`, type: 'success' });

                                // Interview → open WhatsApp
                                if (action.value === 'interviewing' && selectedApplicant.phone) {
                                  const phone = selectedApplicant.phone.replace(/\D/g, '').replace(/^0/, '62');
                                  const msg = encodeURIComponent(
                                    `Halo ${selectedApplicant.name},\n\nTerima kasih telah melamar posisi *${selectedApplicant.campaign?.title || 'di perusahaan kami'}*.\n\nKami ingin mengundang Anda untuk sesi interview. Mohon konfirmasi ketersediaan waktu Anda.\n\nTerima kasih,\nHR Team - HBM`
                                  );
                                  window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
                                }

                                // Rejected → open WhatsApp
                                if (action.value === 'rejected' && selectedApplicant.phone) {
                                  const phone = selectedApplicant.phone.replace(/\D/g, '').replace(/^0/, '62');
                                  const msg = encodeURIComponent(
                                    `Halo ${selectedApplicant.name},\n\nTerima kasih telah melamar posisi *${selectedApplicant.campaign?.title || 'di perusahaan kami'}*.\n\nMaaf, kami lanjut dengan kandidat lain. Semoga sukses untuk karir Anda ke depannya.\n\nTerima kasih,\nHR Team - HBM`
                                  );
                                  window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
                                }
                              } else {
                                setStatusToast({ message: 'Gagal mengubah status. Coba lagi.', type: 'error' });
                              }
                            } catch (err) {
                              console.error('Gagal update status:', err);
                              setStatusToast({ message: 'Koneksi gagal. Periksa jaringan Anda.', type: 'error' });
                            } finally {
                              setStatusUpdating(null);
                            }
                          }}
                          className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl text-[9px] font-bold uppercase tracking-wider border transition-all ${
                            selectedApplicant.status === action.value
                              ? `${action.bg.split(' ')[0]} ${action.text} ${action.border} ring-2 ring-offset-1 ${action.border.replace('border-', 'ring-')} opacity-100 cursor-default`
                              : `${action.bg} ${action.text} ${action.border} opacity-70 hover:opacity-100 active:scale-95`
                          } ${statusUpdating === action.value ? 'animate-pulse pointer-events-none' : ''}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            {statusUpdating === action.value ? 'progress_activity' : action.icon}
                          </span>
                          {action.label}
                        </button>
                      ))}
                    </div>

                    {/* Toast Notification */}
                    {statusToast && (
                      <div className={`mt-3 px-4 py-2.5 rounded-xl text-[10px] font-bold flex items-center gap-2 animate-in slide-in-from-bottom duration-300 ${
                        statusToast.type === 'success' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-red-50 text-red-600 border border-red-200'
                      }`}>
                        <span className="material-symbols-outlined text-[16px]">
                          {statusToast.type === 'success' ? 'check_circle' : 'error'}
                        </span>
                        {statusToast.message}
                      </div>
                    )}
                  </div>

                  {/* View Action Buttons */}
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setIsAnswersModalOpen(true)}
                      className="flex-1 bg-surface-container-high/80 text-on-surface font-bold py-2.5 rounded-lg text-[9px] uppercase tracking-wider hover:bg-surface-container-highest transition-all flex items-center justify-center gap-1.5 border border-outline-variant/10"
                    >
                      <span className="material-symbols-outlined text-[14px]">quiz</span>
                      Jawaban
                    </button>
                    <button 
                      onClick={() => setIsBiodataModalOpen(true)}
                      className="flex-1 bg-primary text-white font-black py-2.5 rounded-lg text-[9px] uppercase tracking-widest shadow-md shadow-primary/20 hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[14px]">description</span>
                      Biodata
                    </button>
                    <button 
                      onClick={() => {
                        setEditForm({
                          name: selectedApplicant.name || '',
                          email: selectedApplicant.email || '',
                          phone: selectedApplicant.phone || '',
                          birth_place: selectedApplicant.birth_place || '',
                          birth_date: selectedApplicant.birth_date ? selectedApplicant.birth_date.split('T')[0] : '',
                          address: selectedApplicant.address || '',
                          education: selectedApplicant.education || '',
                          experience_years: String(selectedApplicant.experience_years || '0'),
                          current_job_title: selectedApplicant.current_job_title || '',
                        });
                        setIsEditModalOpen(true);
                      }}
                      className="px-3 py-2.5 bg-blue-50 text-blue-500 rounded-lg text-[9px] font-bold border border-blue-200 hover:bg-blue-100 hover:text-blue-600 active:scale-95 transition-all flex items-center justify-center"
                      title="Edit Pelamar"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button 
                      onClick={async () => {
                        if (!window.confirm(`Hapus data ${selectedApplicant.name}? Tindakan ini tidak dapat dibatalkan.`)) return;
                        try {
                          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/${selectedApplicant.id}`, {
                            method: 'DELETE',
                            headers: { 'Accept': 'application/json' },
                          });
                          if (res.ok) {
                            setApplicants(prev => prev.filter(a => a.id !== selectedApplicant.id));
                            setSelectedId(null);
                            setStatusToast({ message: 'Data pelamar berhasil dihapus.', type: 'success' });
                          } else {
                            setStatusToast({ message: 'Gagal menghapus data.', type: 'error' });
                          }
                        } catch {
                          setStatusToast({ message: 'Koneksi gagal.', type: 'error' });
                        }
                      }}
                      className="px-3 py-2.5 bg-red-50 text-red-500 rounded-lg text-[9px] font-bold border border-red-200 hover:bg-red-100 hover:text-red-600 active:scale-95 transition-all flex items-center justify-center"
                      title="Hapus Pelamar"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-3xl border-2 border-dashed border-outline-variant/20 p-16 text-center sticky top-24">
                <span className="material-symbols-outlined text-5xl text-outline-variant/20 mb-4 block">person_search</span>
                <p className="text-on-surface-variant text-sm font-medium">Pilih pelamar dari tabel</p>
                <p className="text-outline-variant text-xs mt-1">untuk melihat tinjauan detail.</p>
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* Full-page Detail View */
        <div className="fixed inset-0 z-[100] bg-surface-container-lowest overflow-y-auto animate-in slide-in-from-bottom duration-500 print:static print:inset-auto print:overflow-visible">
          <div className="max-w-4xl mx-auto py-12 px-8 print:py-6 print:px-0 print:max-w-none">
            {selectedApplicant ? (
              <>
                {/* Fixed Control Bar */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8 sm:mb-12 print:hidden bg-gradient-to-r from-surface-container-low to-surface-container/50 p-4 sm:p-5 rounded-2xl border border-outline-variant/20">
                  <button onClick={handleCloseBiodata} className="w-full sm:w-auto flex items-center justify-center gap-2 text-xs font-black text-on-surface-variant bg-surface-container-lowest px-5 py-2.5 rounded-xl shadow-sm border border-outline-variant/30 hover:bg-surface-container-low hover:shadow-md transition-all">
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span> KEMBALI
                  </button>
                  <button onClick={() => window.print()} className="w-full sm:w-auto bg-slate-900 text-white px-8 py-3 rounded-xl text-xs font-black shadow-xl flex items-center justify-center gap-2 hover:bg-slate-800 transition-all">
                    <span className="material-symbols-outlined text-[18px]">print</span> CETAK / PDF
                  </button>
                </div>

                {/* Header Information */}
                <div className="flex flex-col sm:flex-row justify-between items-center sm:items-start border-b-2 border-outline-variant/25 pb-10 mb-12 print:pb-6 print:mb-6 gap-6 sm:gap-0">
                  <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-center sm:items-center">
                    {selectedApplicant.photo_self ? (
                      <div 
                        className="w-24 h-24 sm:w-28 sm:h-28 print:w-20 print:h-20 bg-slate-950 rounded-2xl overflow-hidden border-2 border-outline-variant/25 shadow-lg shrink-0 cursor-zoom-in relative group transition-all hover:border-primary/40"
                        onClick={() => setLightboxImage(selectedApplicant.file_urls?.photo_self ?? null)}
                      >
                        {/* Blurred background image to fill sidebars */}
                        <img 
                          src={selectedApplicant.file_urls?.photo_self} 
                          className="absolute inset-0 w-full h-full object-cover blur-md opacity-30 scale-110 pointer-events-none"
                          alt=""
                        />
                        {/* Main uncropped photo */}
                        <img 
                          src={selectedApplicant.file_urls?.photo_self} 
                          className="relative w-full h-full object-contain z-10 transition-transform duration-300 group-hover:scale-105" 
                          alt="Foto Pelamar"
                        />
                        {/* Zoom overlay */}
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white z-20 print:hidden">
                          <span className="material-symbols-outlined text-xl">zoom_in</span>
                        </div>
                      </div>
                    ) : (
                      <div className="w-24 h-24 sm:w-28 sm:h-28 print:w-20 print:h-20 bg-gradient-to-br from-surface-container to-surface-container-low rounded-2xl overflow-hidden border-2 border-outline-variant/25 shadow-lg shrink-0 flex items-center justify-center text-4xl font-black text-outline-variant/70">
                        {getInitials(selectedApplicant.name)}
                      </div>
                    )}
                    <div className="text-center sm:text-left">
                      <h1 className="text-xl sm:text-2xl print:text-xl font-black tracking-tight text-on-surface mb-1.5 print:mb-1">{selectedApplicant.name.toUpperCase()}</h1>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.15em]">{selectedApplicant.campaign?.title || 'GENERAL APPLICANT'}</p>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3 mt-4">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-on-surface-variant bg-surface-container-low px-2 py-1 rounded-lg border border-outline-variant/25">
                          <span className="material-symbols-outlined text-[12px]">mail</span>
                          {selectedApplicant.email || '-'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-on-surface-variant bg-surface-container-low px-2 py-1 rounded-lg border border-outline-variant/25">
                          <span className="material-symbols-outlined text-[12px]">call</span>
                          {selectedApplicant.phone || '-'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    {selectedApplicant.is_scoring_enabled !== false ? (
                      <div className={`p-4 rounded-2xl text-center min-w-[100px] sm:min-w-[120px] print:min-w-[100px] border-2 ${getScoreColor(selectedApplicant.score).bg} ${getScoreColor(selectedApplicant.score).border}`}>
                        <p className="text-[8px] font-black text-outline-variant uppercase tracking-widest mb-1 print:mb-0.5">TOTAL SCORE</p>
                        <p className={`text-3xl sm:text-4xl print:text-3xl font-black ${getScoreColor(selectedApplicant.score).text}`}>{selectedApplicant.score}</p>
                        <p className="text-[9px] font-bold text-outline-variant mt-1">/ 100</p>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl text-center min-w-[100px] sm:min-w-[120px] print:hidden border border-dashed border-outline-variant/25 bg-surface-container-low flex flex-col items-center justify-center opacity-60">
                        <span className="material-symbols-outlined text-outline-variant text-lg">leaderboard_off</span>
                        <p className="text-[7px] font-black text-outline-variant uppercase tracking-widest mt-1">SCORING OFF</p>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 mt-1 print:hidden select-none">
                      <span className="text-[8px] font-bold text-outline-variant uppercase tracking-wider">Scoring</span>
                      <button
                        disabled={scoringUpdating}
                        onClick={() => handleToggleScoring(selectedApplicant.id, !selectedApplicant.is_scoring_enabled)}
                        className={`relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          selectedApplicant.is_scoring_enabled !== false ? 'bg-primary' : 'bg-surface-container-high'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-surface-container-lowest shadow ring-0 transition duration-200 ease-in-out ${
                            selectedApplicant.is_scoring_enabled !== false ? 'translate-x-3' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Body Content */}
                <div className="flex flex-col lg:grid lg:grid-cols-3 gap-8 lg:gap-12 print:gap-8">
                  <div className="lg:col-span-2 space-y-10 print:space-y-6">
                    <section>
                      <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-outline-variant border-b border-outline-variant/15 pb-2 mb-4 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px]">person</span>
                        Profile Summary
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                        {[
                          { icon: 'cake', l: 'Tempat, Tgl Lahir', v: `${selectedApplicant.birth_place || '-'}, ${formatDate(selectedApplicant.birth_date)}` },
                          { icon: 'location_on', l: 'Alamat Domisili', v: selectedApplicant.address || '-' },
                          { icon: 'school', l: 'Pendidikan', v: (selectedApplicant.education || '-').toUpperCase() },
                          { 
                            icon: 'work_history', 
                            l: 'Pengalaman', 
                            v: (() => {
                              const exp = selectedApplicant.experience_years || selectedApplicant.metadata?.experience_years || '0';
                              return exp === 'fresh-graduate' || exp === '0' ? 'Fresh Graduate' : `${exp} Tahun`;
                            })() 
                          },
                          { icon: 'badge', l: 'Posisi Terakhir', v: selectedApplicant.current_job_title || '-' },
                          { icon: 'verified', l: 'Status', v: selectedApplicant.status || '-' },
                          { icon: 'wc', l: 'Gender', v: selectedApplicant.gender === 'male' ? 'Laki-laki' : selectedApplicant.gender === 'female' ? 'Perempuan' : '-' },
                          ...(selectedApplicant.portfolio_url ? [{ icon: 'link', l: 'Portfolio URL', v: selectedApplicant.portfolio_url, isLink: true }] : []),
                          ...(selectedApplicant.github_url ? [{ icon: 'code', l: 'GitHub URL', v: selectedApplicant.github_url, isLink: true }] : []),
                        ].map((item, i) => (
                          <div key={i} className="break-inside-avoid-page flex items-start gap-2">
                            <span className="material-symbols-outlined text-[14px] text-outline-variant/70 mt-0.5 shrink-0">{item.icon}</span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[8px] font-bold text-outline-variant uppercase mb-0.5 tracking-wider">{item.l}</p>
                              {(item as any).isLink ? (
                                <a href={item.v} target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary hover:underline truncate block" title={item.v}>
                                  {item.v}
                                </a>
                              ) : (
                                <p className="text-xs font-semibold text-on-surface break-words">{item.v}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>



                    <section className={selectedApplicant.is_scoring_enabled === false ? "print:hidden" : ""}>
                      <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-outline-variant border-b border-outline-variant/15 pb-2 mb-4 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px]">analytics</span>
                        Competency Analysis
                      </h2>
                      {selectedApplicant.is_scoring_enabled !== false ? (
                        <div className="grid grid-cols-2 gap-6">
                          {[
                            { label: 'Education', val: selectedApplicant.metadata?.score_breakdown?.education || 0, gradient: 'from-violet-500 to-purple-600' },
                            { label: 'Experience', val: selectedApplicant.metadata?.score_breakdown?.experience || 0, gradient: 'from-emerald-500 to-teal-600' },
                            { label: 'Documents', val: selectedApplicant.metadata?.score_breakdown?.document_completeness || 0, gradient: 'from-primary to-primary-dim' },
                            { label: 'Cert. & Portfolio', val: selectedApplicant.metadata?.score_breakdown?.certificate_portfolio || 0, gradient: 'from-amber-500 to-orange-600' },
                          ].map((s, i) => (
                            <div key={i} className="bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/15">
                              <div className="flex justify-between text-[9px] font-black mb-1.5 uppercase">
                                <span className="text-on-surface-variant">{s.label}</span>
                                <span className="text-on-surface">{s.val} PTS</span>
                              </div>
                              <div className="h-2 w-full bg-surface-container rounded-full overflow-hidden mt-2">
                                <div className={`bg-gradient-to-r ${s.gradient} h-full rounded-full`} style={{ width: `${Math.min(s.val, 100)}%` }}></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 bg-surface-container-low border border-outline-variant/15 rounded-xl text-center">
                          <span className="material-symbols-outlined text-outline-variant text-2xl mb-1.5 block">leaderboard_off</span>
                          <p className="text-xs text-on-surface-variant font-semibold">Skor kalkulasi kompetensi dinonaktifkan untuk pelamar ini</p>
                        </div>
                      )}
                    </section>
                  </div>

                  <div className="lg:col-span-1 space-y-10 print:space-y-6">
                    <section>
                      <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-outline-variant border-b border-outline-variant/15 pb-2 mb-4 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px]">verified</span>
                        Documents & Verification
                      </h2>
                      
                      <div className="space-y-4 print:hidden">
                        {selectedApplicant.photo_ktp && (
                          <div 
                            className="aspect-video bg-surface-container rounded-xl overflow-hidden border border-outline-variant/25 cursor-pointer hover:shadow-lg transition-all flex items-center justify-center relative group" 
                            onClick={() => { if (ktpUrl) setLightboxImage(ktpUrl); }}
                          >
                            {ktpUrl ? (
                              <>
                                <img src={ktpUrl} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-300" alt="KTP" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <span className="material-symbols-outlined text-2xl">zoom_in</span>
                                </div>
                              </>
                            ) : (
                              <div className="flex flex-col items-center gap-2 text-outline-variant">
                                <div className="w-6 h-6 border-2 border-outline-variant/40 border-t-primary rounded-full animate-spin"></div>
                                <span className="text-[10px] font-bold">Memuat KTP...</span>
                              </div>
                            )}
                          </div>
                        )}
                        <p className="text-[10px] font-bold text-center text-outline-variant">DOKUMEN KTP TERAMPIR</p>
                      </div>

                      {/* Other Documents */}
                      <div className="space-y-3 pt-6 print:hidden">
                        <h3 className="text-[9px] font-black uppercase tracking-widest text-outline-variant mb-2">Dokumen Pendukung</h3>
                        
                        {/* CV */}
                        {selectedApplicant.document_cv && (
                          <a href={selectedApplicant.file_urls?.document_cv} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 bg-surface-container-lowest border border-outline-variant/15 rounded-xl hover:border-primary/30 hover:bg-primary/5 transition-all group">
                            <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center text-red-600 group-hover:bg-primary/10 group-hover:text-primary">
                              <span className="material-symbols-outlined text-lg">description</span>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-bold text-on-surface">CV / Resume</p>
                              <p className="text-[10px] text-outline-variant text-truncate max-w-[150px]">Pilih untuk mengunduh</p>
                            </div>
                            <span className="material-symbols-outlined text-outline-variant/70 text-sm group-hover:text-primary">download</span>
                          </a>
                        )}

                        {/* Ijazah */}
                        {selectedApplicant.document_ijazah && (
                          <a href={selectedApplicant.file_urls?.document_ijazah} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 bg-surface-container-lowest border border-outline-variant/15 rounded-xl hover:border-primary/30 hover:bg-primary/5 transition-all group">
                            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 group-hover:bg-primary/10 group-hover:text-primary">
                              <span className="material-symbols-outlined text-lg">workspace_premium</span>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-bold text-on-surface">Ijazah Terakhir</p>
                              <p className="text-[10px] text-outline-variant text-truncate max-w-[150px]">Pilih untuk mengunduh</p>
                            </div>
                            <span className="material-symbols-outlined text-outline-variant/70 text-sm group-hover:text-primary">download</span>
                          </a>
                        )}

                        {/* Sertifikat (Multiple) */}
                        {selectedApplicant.document_sertifikat && Array.isArray(selectedApplicant.document_sertifikat) && selectedApplicant.document_sertifikat.length > 0 && (
                          <div className="space-y-2">
                            {selectedApplicant.document_sertifikat.map((_cert: string, idx: number) => (
                              <a key={idx} href={selectedApplicant.file_urls?.document_sertifikat?.[idx]} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 bg-surface-container-lowest border border-outline-variant/15 rounded-xl hover:border-primary/30 hover:bg-primary/5 transition-all group">
                                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 group-hover:bg-primary/10 group-hover:text-primary">
                                  <span className="material-symbols-outlined text-lg">history_edu</span>
                                </div>
                                <div className="flex-1">
                                  <p className="text-xs font-bold text-on-surface">Sertifikat {idx + 1}</p>
                                  <p className="text-[10px] text-outline-variant text-truncate max-w-[150px]">Pilih untuk mengunduh</p>
                                </div>
                                <span className="material-symbols-outlined text-outline-variant/70 text-sm group-hover:text-primary">download</span>
                              </a>
                            ))}
                          </div>
                        )}
                        
                        {!selectedApplicant.document_cv && !selectedApplicant.document_ijazah && (!selectedApplicant.document_sertifikat || selectedApplicant.document_sertifikat.length === 0) && (
                           <div className="text-center p-4 bg-surface-container-low border border-outline-variant/15 rounded-xl">
                              <span className="material-symbols-outlined text-outline-variant/70 text-2xl mb-1">sentiment_dissatisfied</span>
                              <p className="text-[10px] text-outline-variant font-medium tracking-wide">TIDAK ADA DOKUMEN PENDUKUNG</p>
                           </div>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
                
              </>
            ) : (
              <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
                <div className="w-12 h-12 rounded-full border-4 border-outline-variant/15 border-t-primary animate-spin"></div>
                <div className="flex flex-col items-center gap-1 text-center">
                  <p className="text-sm font-bold text-on-surface animate-pulse">Memuat Profil Kandidat</p>
                  <p className="text-[11px] font-semibold text-outline-variant">Sedang mengambil data terbaru dari server...</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Questionnaire Answers Modal */}
      {isAnswersModalOpen && selectedApplicant && (() => {
        // Build a tree structure from flat answers using question.parent_id
        type AnswerNode = {
          id: number;
          answer: string;
          score: number;
          question?: { id: number; question: string; type: string; parent_id?: number | null };
          children: AnswerNode[];
          depth: number;
        };
        const allAnswers = selectedApplicant.answers || [];
        const nodeMap = new Map<number, AnswerNode>();
        const roots: AnswerNode[] = [];

        // First pass: create nodes
        allAnswers.forEach(ans => {
          if (!ans.question) return;
          nodeMap.set(ans.question.id, { ...ans, children: [], depth: 0 });
        });

        // Second pass: link parent-child
        allAnswers.forEach(ans => {
          if (!ans.question) return;
          const node = nodeMap.get(ans.question.id);
          if (!node) return;
          if (ans.question.parent_id && nodeMap.has(ans.question.parent_id)) {
            const parent = nodeMap.get(ans.question.parent_id)!;
            node.depth = parent.depth + 1;
            parent.children.push(node);
          } else {
            roots.push(node);
          }
        });

        // Propagate depth for deeply nested
        const setDepths = (nodes: AnswerNode[], d: number) => {
          nodes.forEach(n => { n.depth = d; setDepths(n.children, d + 1); });
        };
        setDepths(roots, 0);

        // Recursive render
        const renderNode = (node: AnswerNode, index: number, isChild: boolean) => {
          const depth = node.depth;
          const hasChildren = node.children.length > 0;
          const depthColors = [
            { bg: 'bg-surface-container-low', border: 'border-outline-variant/15', label: 'text-primary', connector: 'bg-primary' },
            { bg: 'bg-blue-50/60', border: 'border-blue-100', label: 'text-blue-600', connector: 'bg-blue-400' },
            { bg: 'bg-violet-50/60', border: 'border-violet-100', label: 'text-violet-600', connector: 'bg-violet-400' },
            { bg: 'bg-amber-50/60', border: 'border-amber-100', label: 'text-amber-600', connector: 'bg-amber-400' },
            { bg: 'bg-emerald-50/60', border: 'border-emerald-100', label: 'text-emerald-600', connector: 'bg-emerald-400' },
          ];
          const color = depthColors[Math.min(depth, depthColors.length - 1)];

          return (
            <div key={node.id} className="relative">
              {/* Connector line for child questions */}
              {isChild && (
                <div className="flex items-center gap-2 mb-1.5 ml-2">
                  <div className={`w-5 h-px ${color.connector}`}></div>
                  <div className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px] text-outline-variant">subdirectory_arrow_right</span>
                    <span className={`text-[8px] font-black uppercase tracking-widest ${color.label}`}>Pertanyaan Lanjutan</span>
                  </div>
                </div>
              )}
              <div className={`${color.bg} p-5 rounded-2xl border ${color.border} transition-all`}>
                <div className="flex items-start justify-between mb-2">
                  <p className={`text-[9px] font-black uppercase tracking-widest ${color.label}`}>
                    {isChild ? `↳ Level ${depth + 1}` : `Pertanyaan ${index + 1}`}
                  </p>
                  {node.question?.type && (
                    <span className="text-[8px] font-bold text-outline-variant bg-surface-container-lowest px-2 py-0.5 rounded-md border border-outline-variant/15 uppercase">
                      {node.question.type === 'multiple_choice' ? 'Pilihan' : node.question.type === 'textarea' ? 'Esai' : node.question.type}
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-on-surface mb-3 text-sm leading-relaxed">{node.question?.question}</h4>
                <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/15 text-sm leading-relaxed text-on-surface">
                  {node.answer ? (
                    node.question?.type === 'textarea' ? (
                      <div className="prose prose-sm max-w-none prose-p:my-1 prose-li:my-0" dangerouslySetInnerHTML={{ __html: node.answer }} />
                    ) : (
                      node.answer
                    )
                  ) : (
                    <span className="italic text-outline-variant">Tidak ada jawaban.</span>
                  )}
                </div>
                {node.score > 0 && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[13px] text-emerald-500">check_circle</span>
                    <span className="text-[10px] font-bold text-emerald-600">+{node.score} poin</span>
                  </div>
                )}
              </div>
              {/* Render children with indentation */}
              {hasChildren && (
                <div className="ml-6 mt-2 pl-4 border-l-2 border-dashed border-outline-variant/25 space-y-2">
                  {node.children.map((child, ci) => renderNode(child, ci, true))}
                </div>
              )}
            </div>
          );
        };

        return (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-surface-container-lowest w-full max-w-4xl max-h-[85vh] rounded-3xl flex flex-col overflow-hidden shadow-2xl scale-up-center">
              <div className="px-10 py-7 border-b border-outline-variant/15 flex justify-between items-center bg-gradient-to-r from-surface-container-low to-surface-container-lowest">
                <div>
                  <h3 className="font-black text-xl text-on-surface">Review Jawaban</h3>
                  <p className="text-[11px] font-bold text-primary mt-1 uppercase tracking-widest">{selectedApplicant.name}</p>
                  {roots.length > 0 && (
                    <p className="text-[10px] text-outline-variant mt-1">
                      {allAnswers.length} jawaban · {roots.length} pertanyaan utama · {allAnswers.length - roots.length} percabangan
                    </p>
                  )}
                </div>
                <button onClick={() => setIsAnswersModalOpen(false)} className="w-10 h-10 bg-surface-container rounded-xl flex items-center justify-center hover:bg-surface-container-high transition-all">
                  <span className="material-symbols-outlined text-on-surface-variant text-[20px]">close</span>
                </button>
              </div>
              <div className="p-8 overflow-y-auto space-y-4">
                {roots.length > 0 ? (
                  roots.map((node, idx) => renderNode(node, idx, false))
                ) : (
                  <div className="py-16 text-center">
                    <span className="material-symbols-outlined text-4xl text-outline-variant/50 mb-3 block">quiz</span>
                    <p className="text-outline-variant text-sm font-medium">Belum ada jawaban kuesioner tambahan.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Lightbox for zooming KTP/Foto Diri */}
      {lightboxImage && (
        <div 
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in"
          onClick={() => setLightboxImage(null)}
        >
          <img 
            src={lightboxImage} 
            alt="Enlarged" 
            className="max-w-full max-h-full object-contain drop-shadow-2xl rounded-lg" 
          />
          <button className="absolute top-6 right-6 text-white bg-white/20 hover:bg-white/40 rounded-full w-12 h-12 flex items-center justify-center transition-colors">
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>
        </div>
      )}

      {/* Edit Applicant Modal */}
      {isEditModalOpen && selectedApplicant && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in" onClick={() => setIsEditModalOpen(false)}>
          <div className="bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/15">
              <h3 className="text-sm font-black text-on-surface uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary">edit_note</span>
                Edit Data Pelamar
              </h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1.5 hover:bg-surface-container rounded-lg transition-colors">
                <span className="material-symbols-outlined text-[20px] text-outline-variant">close</span>
              </button>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              setEditSaving(true);
              try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/applicants/${selectedApplicant.id}`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                  body: JSON.stringify(editForm),
                });
                if (res.ok) {
                  const json = await res.json();
                  setApplicants(prev => prev.map(a => a.id === selectedApplicant.id ? { ...a, ...json.data } : a));
                  setIsEditModalOpen(false);
                  setStatusToast({ message: 'Data berhasil diperbarui.', type: 'success' });
                } else {
                  const err = await res.json().catch(() => null);
                  setStatusToast({ message: err?.message || 'Gagal menyimpan.', type: 'error' });
                }
              } catch {
                setStatusToast({ message: 'Koneksi gagal.', type: 'error' });
              } finally {
                setEditSaving(false);
              }
            }} className="p-6 space-y-4">
              {[
                { key: 'name', label: 'Nama Lengkap', type: 'text', icon: 'person' },
                { key: 'email', label: 'Email', type: 'email', icon: 'mail' },
                { key: 'phone', label: 'No. Telepon', type: 'text', icon: 'call' },
                { key: 'birth_place', label: 'Tempat Lahir', type: 'text', icon: 'location_city' },
                { key: 'birth_date', label: 'Tanggal Lahir', type: 'date', icon: 'cake' },
                { key: 'address', label: 'Alamat', type: 'text', icon: 'location_on' },
                { key: 'education', label: 'Pendidikan', type: 'text', icon: 'school' },
                { key: 'experience_years', label: 'Pengalaman (Tahun)', type: 'number', icon: 'work_history' },
                { key: 'current_job_title', label: 'Posisi Terakhir', type: 'text', icon: 'badge' },
              ].map(field => (
                <div key={field.key}>
                  <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[14px] text-outline-variant">{field.icon}</span>
                    {field.label}
                  </label>
                  <input
                    type={field.type}
                    value={editForm[field.key] || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                    className="w-full border border-outline-variant/25 rounded-xl px-4 py-2.5 text-sm text-on-surface font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all bg-surface-container-low/50 placeholder:text-outline-variant/70"
                  />
                </div>
              ))}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-on-surface-variant bg-surface-container hover:bg-surface-container-high transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-white bg-primary shadow-md shadow-primary/20 hover:shadow-lg active:scale-[0.99] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {editSaving ? (
                    <><span className="material-symbols-outlined text-[14px] animate-spin">progress_activity</span> Menyimpan...</>
                  ) : (
                    <><span className="material-symbols-outlined text-[14px]">save</span> Simpan Perubahan</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}



// Wrap with Suspense to allow useSearchParams properly
export default function PelamarDashboard() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-outline-variant text-sm">Memuat halaman...</div>}>
      <PelamarContent />
    </Suspense>
  );
}
