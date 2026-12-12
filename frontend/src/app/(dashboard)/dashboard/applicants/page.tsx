'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { getApplicantsChannel } from '@/lib/echo';
import { springSnappy, springSoft } from '@/lib/motion';
import ApplicantFilterFields, { APPLICANT_FILTER_DEFAULTS, APPLICANT_FILTER_LABELS, GENDER_LABELS, type ApplicantFilterValues, type EducationLevelOption } from '@/components/dashboard/applicants/ApplicantFilterFields';
import ApplicantList from '@/components/dashboard/applicants/ApplicantList';
import ApplicantDetailPanel from '@/components/dashboard/applicants/ApplicantDetailPanel';
import AnswersSheet from '@/components/dashboard/applicants/AnswersSheet';
import EditApplicantSheet from '@/components/dashboard/applicants/EditApplicantSheet';
import BiodataView from '@/components/dashboard/applicants/BiodataView';
import Lightbox from '@/components/dashboard/applicants/Lightbox';
import { API_URL, isScored, type Applicant, type SortColumn } from '@/components/dashboard/applicants/types';
import ApplicantMessageModal from '@/components/dashboard/ApplicantMessageModal';
import Button from '@/components/ui/Button';
import Sheet from '@/components/ui/Sheet';
import EmptyState from '@/components/ui/EmptyState';
import { useConfirm } from '@/components/ui/ConfirmProvider';
import type { ApplicantStatus, MessageTemplateRecord } from '@/lib/messageTemplate';

// Status disimpan sebagai kode di state; tampilkan label ramah di chip filter & toast.
const STATUS_CHIP_LABELS: Record<string, string> = {
  pending: 'Baru / Pending',
  interviewing: 'Interview',
  qualified: 'Diterima',
  rejected: 'Ditolak',
};

const authHeaders = () => ({
  Accept: 'application/json',
  Authorization: `Bearer ${localStorage.getItem('admin_token') || localStorage.getItem('token') || ''}`,
});

function PelamarContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const confirm = useConfirm();
  const initialSearch = searchParams?.get('search') || '';
  const initialCampaign = searchParams?.get('campaign') || 'Semua Posisi';
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [scoreFilter, setScoreFilter] = useState('Semua Skor');
  const [expFilter, setExpFilter] = useState('Semua Pengalaman');
  const [campaignFilter, setCampaignFilter] = useState(initialCampaign);
  const [priorityFilter, setPriorityFilter] = useState('Semua Prioritas');
  const [statusFilter, setStatusFilter] = useState('Semua Status');
  const [eduFilter, setEduFilter] = useState(''); // id jenjang dipisah koma
  const [genderFilter, setGenderFilter] = useState('');
  const [educationLevels, setEducationLevels] = useState<EducationLevelOption[]>([]);
  const [dateFilter, setDateFilter] = useState('Semua Waktu');

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [allCampaigns, setAllCampaigns] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationData, setPaginationData] = useState<{ total: number; last_page: number; per_page: number } | null>(null);

  const [isAnswersModalOpen, setIsAnswersModalOpen] = useState(false);
  const [isBiodataModalOpen, setIsBiodataModalOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false); // detail layar penuh di HP
  const [filterSheetOpen, setFilterSheetOpen] = useState(false); // bottom-sheet filter di HP
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [pendingStatus, setPendingStatus] = useState<ApplicantStatus | null>(null);
  const [messageTemplates, setMessageTemplates] = useState<MessageTemplateRecord[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Sorting state
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection(column === 'score' || column === 'created_at' ? 'desc' : 'asc');
    }
  };

  // Template pesan WhatsApp; dipakai popup saat status diubah.
  useEffect(() => {
    fetch(`${API_URL}/api/message-templates`, { headers: authHeaders() })
      .then((res) => res.json())
      .then((json) => { if (json.status === 'success') setMessageTemplates(json.data); })
      .catch((err) => console.error('Gagal memuat template pesan:', err));
  }, []);

  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const [ktpUrl, setKtpUrl] = useState<string | null>(null);
  const [scoringUpdating, setScoringUpdating] = useState<boolean>(false);

  const handleToggleScoring = async (applicantId: number, isEnabled: boolean) => {
    setScoringUpdating(true);
    try {
      const res = await fetch(`${API_URL}/api/applicants/${applicantId}/toggle-scoring`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_scoring_enabled: isEnabled }),
      });
      const result = await res.json();
      if (res.ok && result.status === 'success') {
        const updated = result.applicant;
        const patch = { is_scoring_enabled: updated.is_scoring_enabled, score: updated.score, metadata: updated.metadata };
        setApplicants((prev) => prev.map((a) => (a.id === applicantId ? { ...a, ...patch } : a)));
        setSelectedApplicant((prev) => (prev && prev.id === applicantId ? { ...prev, ...patch } : prev));
        toast.success(updated.is_scoring_enabled ? 'Penilaian diaktifkan.' : 'Penilaian dinonaktifkan.');
      } else {
        toast.error('Gagal mengubah status penilaian.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan lalu coba lagi.');
    } finally {
      setScoringUpdating(false);
    }
  };

  // Foto KTP terenkripsi: ambil sebagai blob lewat API terautentikasi.
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    const loadKtp = async () => {
      if (!selectedApplicant?.photo_ktp) {
        setKtpUrl(null);
        return;
      }
      try {
        const res = await fetch(`${API_URL}/api/applicants/${selectedApplicant.id}/ktp-image`, { headers: authHeaders() });
        if (res.ok) {
          const blob = await res.blob();
          if (active) {
            objectUrl = URL.createObjectURL(blob);
            setKtpUrl(objectUrl);
          }
        } else if (active) {
          setKtpUrl(null);
        }
      } catch (err) {
        console.error('Failed to load KTP image:', err);
        if (active) setKtpUrl(null);
      }
    };

    loadKtp();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedApplicant?.id, selectedApplicant?.photo_ktp]);

  useEffect(() => {
    if (selectedId) {
      setSelectedApplicant((prev) => {
        if (prev && prev.id === selectedId) return prev;
        return applicants.find((a) => a.id === selectedId) ?? null; // hindari data basi
      });
    } else {
      setSelectedApplicant(null);
    }
  }, [selectedId, applicants]);

  // Pelamar terpilih tidak ada di daftar (mis. dari notifikasi) → ambil dari API.
  useEffect(() => {
    if (selectedId && !selectedApplicant) {
      const found = applicants.find((a) => a.id === selectedId);
      if (found) {
        setSelectedApplicant(found);
      } else {
        (async () => {
          try {
            const res = await fetch(`${API_URL}/api/applicants/${selectedId}`, { headers: authHeaders() });
            const result = await res.json();
            if (result.status === 'success') setSelectedApplicant(result.data);
          } catch (err) {
            console.error('Failed to fetch focused applicant:', err);
          }
        })();
      }
    }
  }, [selectedId, selectedApplicant, applicants]);

  // Hidrasi detail lengkap bila objek terpilih belum lengkap. Pelamar yang baru
  // masuk via realtime hanya membawa data ringkas (tanpa relasi `answers` &
  // `file_urls`), sehingga sheet Jawaban / dokumen bisa kosong.
  useEffect(() => {
    if (!selectedId || !selectedApplicant || selectedApplicant.id !== selectedId) return;
    const incomplete = !selectedApplicant.file_urls || !Array.isArray(selectedApplicant.answers);
    if (!incomplete) return;

    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/applicants/${selectedId}`, { headers: authHeaders() });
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
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.delete('id');
    const queryString = params.toString();
    router.push(`/dashboard/applicants${queryString ? `?${queryString}` : ''}`, { scroll: false });
  };

  useEffect(() => {
    // Daftar kampanye untuk filter posisi
    fetch(`${API_URL}/api/campaigns`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setAllCampaigns((json?.data || []).map((c: { title: string }) => c.title)))
      .catch((err) => console.error('Failed to fetch campaigns for filter:', err));

    // Jenjang pendidikan master untuk filter multi-pilih
    fetch(`${API_URL}/api/master/education-levels?per_page=100&is_active=1`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const items: EducationLevelOption[] = json?.data?.data ?? [];
        setEducationLevels(items.map(({ id, name }) => ({ id, name })));
      })
      .catch((err) => console.error('Failed to fetch education levels for filter:', err));
  }, []);

  // Realtime: pelamar baru via Reverb WebSocket
  useEffect(() => {
    const channel = getApplicantsChannel();
    if (!channel) return;

    const handleApplicantApplied = (data: { applicant?: Applicant }) => {
      const incoming = data?.applicant;
      if (!incoming) return;
      setApplicants((prev) => (prev.some((a) => a.id === incoming.id) ? prev : [incoming, ...prev]));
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
      if (eduFilter) params.append('education_levels', eduFilter);
      if (genderFilter) params.append('gender', genderFilter);
      if (expFilter !== 'Semua Pengalaman') params.append('experience', expFilter);
      if (dateFilter !== 'Semua Waktu') params.append('date_filter', dateFilter);
      if (sortColumn) {
        params.append('sort_by', sortColumn);
        params.append('order', sortDirection);
      }

      const response = await fetch(`${API_URL}/api/applicants?${params.toString()}`, { headers: { Accept: 'application/json' } });
      const result = await response.json();

      // Laravel pagination returns data in result.data
      const data: Applicant[] = result.data || [];
      setApplicants(data);
      setPaginationData({ total: result.total, last_page: result.last_page, per_page: result.per_page });
      setCurrentPage(result.current_page);

      // Panel detail mengikuti daftar: pelamar yang tersaring keluar tidak lagi tampil.
      // Kecuali saat membuka biodata dari tautan (?id=) — pelamar itu boleh di luar halaman ini.
      const stillListed = selectedId !== null && data.some((a) => a.id === selectedId);
      if (!stillListed && !searchParams?.get('id')) {
        const focusId = searchParams?.get('focus');
        setSelectedId(focusId ? parseInt(focusId, 10) : (data[0]?.id ?? null));
      }
    } catch (error) {
      console.error('Gagal mengambil data pelamar:', error);
      toast.error('Gagal memuat daftar pelamar.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, campaignFilter, statusFilter, scoreFilter, priorityFilter, eduFilter, genderFilter, expFilter, dateFilter, sortColumn, sortDirection, searchParams, selectedId]);

  // Initial fetch and fetch on filter change (debounce ketikan/filter)
  useEffect(() => {
    const timer = setTimeout(() => fetchApplicants(1), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sengaja hanya saat filter berubah
  }, [searchQuery, campaignFilter, statusFilter, scoreFilter, priorityFilter, eduFilter, genderFilter, expFilter, dateFilter]);

  // Fetch when sort changes (instantly)
  useEffect(() => {
    fetchApplicants(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sengaja hanya saat urutan berubah
  }, [sortColumn, sortDirection]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchApplicants(page);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setCampaignFilter('Semua Posisi');
    setStatusFilter('Semua Status');
    setScoreFilter('Semua Skor');
    setPriorityFilter('Semua Prioritas');
    setEduFilter('');
    setGenderFilter('');
    setExpFilter('Semua Pengalaman');
    setDateFilter('Semua Waktu');
    setCurrentPage(1);
  };

  const selectApplicant = (id: number) => {
    setSelectedId(id);
    setMobileDetailOpen(true);
  };

  const handleDelete = async (a: Applicant) => {
    const ok = await confirm({
      title: `Hapus ${a.name}?`,
      message: 'Data pelamar beserta seluruh dokumennya akan dihapus permanen.',
      confirmLabel: 'Hapus',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      const res = await fetch(`${API_URL}/api/applicants/${a.id}`, { method: 'DELETE', headers: { Accept: 'application/json' } });
      if (res.ok) {
        setApplicants((prev) => prev.filter((x) => x.id !== a.id));
        setSelectedId(null);
        setMobileDetailOpen(false);
        toast.success('Data pelamar dihapus.');
      } else {
        toast.error('Gagal menghapus data.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan lalu coba lagi.');
    }
  };

  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    const ok = await confirm({
      title: `Hapus ${count} pelamar?`,
      message: 'Semua data & dokumen pelamar terpilih akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.',
      confirmLabel: `Hapus ${count} pelamar`,
      tone: 'danger',
    });
    if (!ok) return;
    setBulkDeleting(true);
    try {
      const res = await fetch(`${API_URL}/api/applicants/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      if (res.ok) {
        setApplicants((prev) => prev.filter((a) => !selectedIds.has(a.id)));
        if (selectedId && selectedIds.has(selectedId)) setSelectedId(null);
        toast.success(`${count} pelamar dihapus.`);
        setSelectedIds(new Set());
      } else {
        toast.error('Gagal menghapus data.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan lalu coba lagi.');
    } finally {
      setBulkDeleting(false);
    }
  };

  // --- Filter ringkas: nilai, setter, dan daftar chip aktif ---
  const filterValues: ApplicantFilterValues = {
    gender: genderFilter,
    status: statusFilter,
    score: scoreFilter,
    campaign: campaignFilter,
    priority: priorityFilter,
    education: eduFilter,
    experience: expFilter,
    date: dateFilter,
  };
  const filterSetters: Record<keyof ApplicantFilterValues, (v: string) => void> = {
    gender: setGenderFilter,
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
  // Label ramah untuk nilai chip: kode status/gender & id jenjang diterjemahkan.
  const chipValue = (k: keyof ApplicantFilterValues): string => {
    const v = filterValues[k];
    if (k === 'status') return STATUS_CHIP_LABELS[v] ?? v;
    if (k === 'gender') return GENDER_LABELS[v] ?? v;
    if (k === 'education') {
      return v.split(',').map((id) => educationLevels.find((l) => String(l.id) === id)?.name ?? id).join(', ');
    }
    return v;
  };

  // Ringkasan di header (rata-rata & skor tinggi dihitung dari halaman yang tampil).
  const scored = applicants.filter(isScored);
  const avgScore = scored.length ? Math.round(scored.reduce((sum, a) => sum + a.score, 0) / scored.length) : null;
  const highCount = scored.filter((a) => a.score >= 80).length;
  const multiPage = (paginationData?.last_page ?? 1) > 1;

  const detailProps = selectedApplicant && {
    applicant: selectedApplicant,
    ktpUrl,
    scoringUpdating,
    statusBusy: pendingStatus !== null,
    onToggleScoring: (enabled: boolean) => handleToggleScoring(selectedApplicant.id, enabled),
    onLightbox: setLightboxImage,
    onChangeStatus: setPendingStatus,
    onOpenAnswers: () => setIsAnswersModalOpen(true),
    onOpenBiodata: () => setIsBiodataModalOpen(true),
    onEdit: () => setIsEditModalOpen(true),
    onDelete: () => handleDelete(selectedApplicant),
  };

  return (
    <main className="min-h-screen">
      {/* Gaya cetak untuk Biodata */}
      <style jsx global>{`
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          @page { size: auto; margin: 15mm; }
          header, nav, aside:not(.print-only) { display: none !important; }
        }
      `}</style>

      {/* Judul + ringkasan sebaris (bukan deretan kartu statistik) */}
      <header className="no-print mb-5 hbm-reveal">
        <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">Pelamar</h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          <span className="font-bold text-on-surface tabular-nums">{paginationData?.total ?? applicants.length}</span> pelamar
          {avgScore !== null && (
            <>
              <span className="mx-2 text-outline-variant">•</span>
              rata-rata skor <span className="font-bold text-on-surface tabular-nums">{avgScore}</span>
              <span className="mx-2 text-outline-variant">•</span>
              <span className="font-bold text-success tabular-nums">{highCount}</span> skor ≥ 80
              {multiPage && <span className="text-outline"> (halaman ini)</span>}
            </>
          )}
        </p>
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:items-start lg:gap-6">
        {/* Kolom daftar */}
        <section className="min-w-0 space-y-4">
          {/* Toolbar: cari + filter */}
          <div className="no-print space-y-3">
            <div className="flex items-center gap-2">
              <div className="field flex-1 shadow-float">
                <span className="material-symbols-outlined field-icon">search</span>
                <input
                  type="search"
                  placeholder="Cari nama atau email…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="field-input min-h-11"
                  aria-label="Cari pelamar"
                />
              </div>

              {/* Desktop: Popover */}
              <Popover className="relative hidden lg:block">
                <PopoverButton className="flex min-h-12 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-on-surface shadow-float ring-1 ring-outline-variant/40 transition-colors hover:text-primary focus:outline-none data-[open]:text-primary data-[open]:ring-primary/50">
                  <span className="material-symbols-outlined text-[20px]">tune</span>
                  Filter
                  {activeFilterKeys.length > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-black text-on-primary">{activeFilterKeys.length}</span>
                  )}
                </PopoverButton>
                <PopoverPanel
                  anchor={{ to: 'bottom end', gap: 8 }}
                  transition
                  className="z-30 w-[34rem] max-w-[90vw] rounded-2xl bg-white p-5 shadow-float-hover ring-1 ring-outline-variant/30 origin-top-right transition duration-200 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
                >
                  <ApplicantFilterFields values={filterValues} onChange={handleFilterChange} campaigns={allCampaigns} educationLevels={educationLevels} columns={2} />
                  <div className="mt-4 flex justify-end">
                    <Button variant="ghost" size="sm" icon="restart_alt" onClick={resetFilters}>Reset semua filter</Button>
                  </div>
                </PopoverPanel>
              </Popover>

              {/* HP: bottom-sheet */}
              <button
                onClick={() => setFilterSheetOpen(true)}
                className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-on-surface shadow-float ring-1 ring-outline-variant/40 active:scale-95 transition-transform lg:hidden"
                aria-label={`Filter${activeFilterKeys.length ? `, ${activeFilterKeys.length} aktif` : ''}`}
              >
                <span className="material-symbols-outlined">tune</span>
                {activeFilterKeys.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-black text-on-primary ring-2 ring-surface">{activeFilterKeys.length}</span>
                )}
              </button>
            </div>

            {/* Chip filter aktif */}
            <AnimatePresence initial={false}>
              {activeFilterKeys.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap items-center gap-2 overflow-hidden"
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {activeFilterKeys.map((k) => (
                      <motion.span
                        key={k}
                        layout
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={springSnappy}
                        className="inline-flex max-w-full items-center gap-1 rounded-full bg-white py-1 pl-3 pr-1 text-[13px] font-semibold text-primary shadow-sm ring-1 ring-primary/25"
                      >
                        <span className="text-on-surface-variant">{APPLICANT_FILTER_LABELS[k]}:</span>
                        <span className="max-w-[12rem] truncate">{chipValue(k)}</span>
                        <button
                          onClick={() => handleFilterChange(k, APPLICANT_FILTER_DEFAULTS[k])}
                          className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-primary/10"
                          aria-label={`Hapus filter ${APPLICANT_FILTER_LABELS[k]}`}
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                  <button onClick={resetFilters} className="min-h-9 px-2 text-[13px] font-bold text-on-surface-variant underline underline-offset-2 hover:text-primary">
                    Reset semua
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <ApplicantList
            applicants={applicants}
            loading={loading}
            selectedId={selectedId}
            onSelect={selectApplicant}
            checked={selectedIds}
            onCheckedChange={setSelectedIds}
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={handleSort}
            pagination={paginationData}
            currentPage={currentPage}
            onPageChange={handlePageChange}
            hasFilters={activeFilterKeys.length > 0 || !!searchQuery}
            onResetFilters={resetFilters}
          />
        </section>

        {/* Panel detail desktop: menempel saat daftar di-scroll */}
        <aside className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-2xl print:hidden">
          <AnimatePresence mode="wait" initial={false}>
            {detailProps ? (
              <motion.div
                key={detailProps.applicant.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={springSoft}
              >
                <ApplicantDetailPanel {...detailProps} />
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl bg-white shadow-float">
                <EmptyState icon="person_search" title="Pilih pelamar" description="Klik salah satu baris untuk melihat profil, skor, dan dokumennya." />
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      </div>

      {/* Detail layar penuh di HP — meluncur dari kanan */}
      <AnimatePresence>
        {mobileDetailOpen && detailProps && (
          <motion.div
            className="fixed inset-0 z-50 overflow-y-auto bg-surface lg:hidden"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={springSoft}
          >
            <div className="sticky top-0 z-10 flex items-center gap-2 bg-surface/90 px-2 py-2 backdrop-blur">
              <button
                onClick={() => setMobileDetailOpen(false)}
                className="flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-bold text-on-surface-variant active:bg-primary/5"
              >
                <span className="material-symbols-outlined">arrow_back</span>
                Daftar pelamar
              </button>
            </div>
            <div className="px-3 pb-8">
              <ApplicantDetailPanel {...detailProps} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bilah aksi massal — melayang di atas bottom nav */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div
            className="fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.5rem)] z-40 flex items-center gap-3 rounded-2xl bg-inverse-surface px-4 py-3 text-inverse-on-surface shadow-float-hover md:inset-x-auto md:bottom-6 md:right-8 md:min-w-[26rem]"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={springSoft}
          >
            <span className="text-sm font-bold tabular-nums">{selectedIds.size} dipilih</span>
            <button onClick={() => setSelectedIds(new Set())} className="min-h-9 px-2 text-sm font-semibold text-inverse-on-surface/70 underline underline-offset-2 hover:text-inverse-on-surface">
              Batal
            </button>
            <Button variant="danger" size="sm" icon="delete_sweep" loading={bulkDeleting} onClick={handleBulkDelete} className="ml-auto">
              Hapus
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sheet filter (HP) */}
      <Sheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter pelamar"
        description={activeFilterKeys.length ? `${activeFilterKeys.length} filter aktif` : undefined}
        footer={
          <>
            <Button variant="secondary" icon="restart_alt" className="flex-1" onClick={resetFilters}>Reset</Button>
            <Button className="flex-1" onClick={() => setFilterSheetOpen(false)}>
              Tampilkan {paginationData ? `${paginationData.total} hasil` : 'hasil'}
            </Button>
          </>
        }
      >
        <ApplicantFilterFields values={filterValues} onChange={handleFilterChange} campaigns={allCampaigns} educationLevels={educationLevels} columns={1} />
      </Sheet>

      {/* Biodata layar penuh (cetak) */}
      <AnimatePresence>
        {isBiodataModalOpen && (
          <BiodataView
            applicant={selectedApplicant}
            ktpUrl={ktpUrl}
            scoringUpdating={scoringUpdating}
            onToggleScoring={(enabled) => selectedApplicant && handleToggleScoring(selectedApplicant.id, enabled)}
            onLightbox={setLightboxImage}
            onClose={handleCloseBiodata}
          />
        )}
      </AnimatePresence>

      {selectedApplicant && (
        <>
          <AnswersSheet applicant={selectedApplicant} open={isAnswersModalOpen} onClose={() => setIsAnswersModalOpen(false)} />
          {isEditModalOpen && (
            <EditApplicantSheet
              applicant={selectedApplicant}
              educationLevels={educationLevels}
              open={isEditModalOpen}
              onClose={() => setIsEditModalOpen(false)}
              onSaved={(updated) => {
                setApplicants((prev) => prev.map((a) => (a.id === selectedApplicant.id ? { ...a, ...updated } : a)));
                setSelectedApplicant((prev) => (prev ? { ...prev, ...updated } : prev));
              }}
            />
          )}
        </>
      )}

      {/* Popup pesan WhatsApp saat status diubah */}
      {pendingStatus && selectedApplicant && (
        <ApplicantMessageModal
          applicant={selectedApplicant}
          status={pendingStatus}
          templates={messageTemplates}
          onClose={() => setPendingStatus(null)}
          onSuccess={(newStatus, interviewAt) => {
            setApplicants((prev) => prev.map((a) => (a.id === selectedApplicant.id ? { ...a, status: newStatus, interview_at: interviewAt } : a)));
            setSelectedApplicant((prev) => (prev ? { ...prev, status: newStatus, interview_at: interviewAt } : prev));
            toast.success(`Status diubah ke "${STATUS_CHIP_LABELS[newStatus]}"`);
            setPendingStatus(null);
          }}
        />
      )}

      <Lightbox src={lightboxImage} onClose={() => setLightboxImage(null)} />
    </main>
  );
}

// Wrap with Suspense to allow useSearchParams properly
export default function PelamarDashboard() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-on-surface-variant">Memuat halaman…</div>}>
      <PelamarContent />
    </Suspense>
  );
}
