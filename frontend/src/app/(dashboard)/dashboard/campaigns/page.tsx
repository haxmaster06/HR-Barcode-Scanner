'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Switch } from '@headlessui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { QRCodeCanvas } from 'qrcode.react';
import clsx from 'clsx';
import QuestionBuilder from '@/components/dashboard/QuestionBuilder';
import CampaignFormSheet from '@/components/dashboard/CampaignFormSheet';
import Button from '@/components/ui/Button';
import Sheet from '@/components/ui/Sheet';
import SegmentedControl from '@/components/ui/SegmentedControl';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useConfirm } from '@/components/ui/ConfirmProvider';
import { springSnappy, springSoft } from '@/lib/motion';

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

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
const PAGE_SIZE = 10;

const PRIORITY: Record<string, { label: string; className: string }> = {
  high: { label: 'Tinggi', className: 'text-error ring-error/25' },
  medium: { label: 'Sedang', className: 'text-amber-800 ring-amber-300/70' },
  low: { label: 'Rendah', className: 'text-on-surface-variant ring-outline-variant/50' },
};
const STATUS: Record<string, { label: string; dot: string }> = {
  active: { label: 'Aktif', dot: 'bg-success' },
  paused: { label: 'Ditangguhkan', dot: 'bg-amber-500' },
  closed: { label: 'Ditutup', dot: 'bg-error' },
};

const applyUrl = (token: string) => `${process.env.NEXT_PUBLIC_APPLICANT_URL || (typeof window !== 'undefined' ? window.location.origin : '')}/${token}`;
const fmtDate = (d?: string, withTime = false) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '';

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  // Fallback untuk koneksi non-HTTPS
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

/** Panel detail: QR (aksi utama), tautan, fakta penting, lalu aksi kelola. */
function CampaignDetail({ c, onToggleScoring, onBuilder, onEdit, onDelete }: {
  c: Campaign;
  onToggleScoring: () => void;
  onBuilder: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const expired = c.barcode_expiry_type === 'limited' && c.expires_at && new Date(c.expires_at) < new Date();
  const closed = c.closed_at && new Date(c.closed_at) < new Date();
  const status = STATUS[c.status] ?? { label: c.status, dot: 'bg-outline' };

  const downloadQr = () => {
    const canvas = qrRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `QR-${c.token}.png`;
    a.click();
    toast.success('QR diunduh.');
  };

  const facts = [
    { label: 'Pelamar', value: String(c.applicants_count || 0), href: `/dashboard/applicants?campaign=${encodeURIComponent(c.title)}` },
    { label: 'Status', value: status.label, dot: status.dot },
    { label: 'Masa berlaku QR', value: c.barcode_expiry_type === 'limited' ? (c.expires_at ? (expired ? 'Sudah kedaluwarsa' : `s.d. ${fmtDate(c.expires_at, true)}`) : 'Tidak diatur') : 'Selamanya', warn: !!expired },
    { label: 'Batas lamaran', value: c.closed_at ? fmtDate(c.closed_at) : 'Tanpa batas', warn: !!closed },
    ...(c.min_education?.name ? [{ label: 'Pendidikan min.', value: c.min_education.name }] : []),
  ];

  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-float">
      <div className="p-5 text-center">
        <motion.div
          key={c.token}
          initial={{ scale: 0.85, rotate: -4, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="mx-auto aspect-square w-full max-w-[13.5rem] rounded-2xl p-3 ring-1 ring-outline-variant/40"
        >
          <QRCodeCanvas
            ref={qrRef}
            value={`${applyUrl(c.token)}?ref=qr`}
            size={240}
            bgColor="#ffffff"
            fgColor="#1e293b"
            level="H"
            includeMargin
            style={{ width: '100%', height: '100%' }}
            imageSettings={{ src: '/logo-hbm-bulat.png', height: 50, width: 50, excavate: false }}
          />
        </motion.div>
        <h2 className="mt-4 font-headline text-xl font-extrabold text-on-surface">{c.title}</h2>
        <p className="text-sm text-on-surface-variant">{[c.department, c.location].filter(Boolean).join(' · ')}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button icon="download" onClick={downloadQr}>Unduh QR</Button>
          <Button
            variant="secondary"
            icon="link"
            onClick={() => copyText(applyUrl(c.token)).then(() => toast.success('Tautan lamaran disalin.'), () => toast.error('Gagal menyalin tautan.'))}
          >
            Salin tautan
          </Button>
        </div>
        <p className="mt-2 truncate text-xs text-outline" title={applyUrl(c.token)}>{applyUrl(c.token).replace(/^https?:\/\//, '')}</p>
      </div>

      <dl className="divide-y divide-outline-variant/20 border-t border-outline-variant/30 px-5">
        {facts.map((f) => (
          <div key={f.label} className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-sm text-on-surface-variant">{f.label}</dt>
            <dd className={clsx('flex items-center gap-1.5 text-right text-sm font-semibold', 'warn' in f && f.warn ? 'text-error' : 'text-on-surface')}>
              {'dot' in f && f.dot && <span className={`h-2 w-2 rounded-full ${f.dot}`} />}
              {'href' in f && f.href ? <Link href={f.href} className="text-primary hover:underline">{f.value} →</Link> : f.value}
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-sm text-on-surface-variant">Penilaian otomatis</dt>
          <dd>
            <Switch
              checked={c.is_scoring_enabled !== false}
              onChange={onToggleScoring}
              className="group relative inline-flex h-7 w-12 items-center rounded-full bg-outline-variant transition-colors data-[checked]:bg-primary"
            >
              <span className="sr-only">Penilaian otomatis</span>
              <span className="inline-block h-5 w-5 translate-x-1 rounded-full bg-white shadow transition-transform group-data-[checked]:translate-x-6" />
            </Switch>
          </dd>
        </div>
      </dl>

      <footer className="flex gap-2 border-t border-outline-variant/30 p-4">
        <Button variant="secondary" icon="quiz" className="min-w-0 flex-1 px-3" onClick={onBuilder}>Kuesioner</Button>
        <Button variant="secondary" icon="edit" className="min-w-0 flex-1 px-3" onClick={onEdit}>Edit</Button>
        <Button variant="secondary" className="w-11 shrink-0 px-0 text-error hover:border-error/40 hover:text-error" onClick={onDelete} aria-label="Hapus kampanye" title="Hapus kampanye">
          <span className="material-symbols-outlined text-[20px]">delete</span>
        </Button>
      </footer>
    </article>
  );
}

function CampaignList() {
  const confirm = useConfirm();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const fetchCampaigns = async () => {
    try {
      const response = await fetch(`${API}/api/campaigns`, { headers: { Accept: 'application/json' } });
      const result = await response.json();
      if (result.status === 'success') {
        setCampaigns(result.data);
        setSelectedCampaign((prev) => (prev ? result.data.find((c: Campaign) => c.id === prev.id) ?? prev : result.data[0] ?? null));
      }
    } catch (error) {
      console.error('Gagal mengambil data kampanye:', error);
      toast.error('Gagal memuat kampanye.');
    } finally {
      setLoading(false);
    }
  };

  // Handle ?create=true (dari tombol "Buat Kampanye" di menu)
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setFormMode('create');
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: 'Hapus kampanye?',
      message: 'Semua data pelamar dan kuesioner yang terkait juga akan terhapus permanen.',
      confirmLabel: 'Hapus',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      const response = await fetch(`${API}/api/campaigns/${id}`, { method: 'DELETE', headers: { Accept: 'application/json' } });
      if (response.ok) {
        setCampaigns((prev) => prev.filter((c) => c.id !== id));
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        if (selectedCampaign?.id === id) {
          setSelectedCampaign(null);
          setMobileDetailOpen(false);
        }
        toast.success('Kampanye dihapus.');
      } else {
        toast.error('Gagal menghapus kampanye.');
      }
    } catch (error) {
      console.error('Gagal menghapus kampanye:', error);
      toast.error('Koneksi gagal.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    const ok = await confirm({
      title: `Hapus ${count} kampanye?`,
      message: 'Kampanye terpilih beserta seluruh pelamar & kuesionernya akan terhapus permanen.',
      confirmLabel: `Hapus ${count} kampanye`,
      tone: 'danger',
    });
    if (!ok) return;
    setIsDeletingBulk(true);
    try {
      const response = await fetch(`${API}/api/campaigns-bulk-delete`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (!response.ok) throw new Error('Gagal menghapus data massal');
      setCampaigns((prev) => prev.filter((c) => !selectedIds.includes(c.id)));
      if (selectedCampaign && selectedIds.includes(selectedCampaign.id)) setSelectedCampaign(null);
      setSelectedIds([]);
      toast.success(`${count} kampanye dihapus.`);
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast.error('Gagal menghapus kampanye terpilih.');
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const handleToggleScoring = async (campaign: Campaign) => {
    const newValue = !(campaign.is_scoring_enabled !== false);
    try {
      const response = await fetch(`${API}/api/campaigns/${campaign.id}`, {
        method: 'PUT',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_scoring_enabled: newValue }),
      });
      const result = await response.json();
      if (result.status === 'success') {
        const updated = { ...campaign, is_scoring_enabled: newValue };
        setCampaigns((prev) => prev.map((c) => (c.id === campaign.id ? updated : c)));
        if (selectedCampaign?.id === campaign.id) setSelectedCampaign(updated);
        toast.success(newValue ? 'Penilaian otomatis aktif untuk pelamar baru.' : 'Penilaian otomatis dimatikan.');
      } else {
        toast.error('Gagal mengubah penilaian.');
      }
    } catch (error) {
      console.error('Gagal mengubah status scoring:', error);
      toast.error('Koneksi gagal.');
    }
  };

  const filteredCampaigns = campaigns.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    const matchSearch = !q || c.title.toLowerCase().includes(q) || c.department.toLowerCase().includes(q);
    return matchSearch && (statusFilter === 'all' || c.priority === statusFilter);
  });
  const totalPages = Math.max(1, Math.ceil(filteredCampaigns.length / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const paginated = filteredCampaigns.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const allChecked = filteredCampaigns.length > 0 && selectedIds.length === filteredCampaigns.length;
  const totalApplicants = campaigns.reduce((sum, c) => sum + (c.applicants_count || 0), 0);
  const activeCount = campaigns.filter((c) => c.status === 'active').length;

  const detail = selectedCampaign && (
    <CampaignDetail
      c={selectedCampaign}
      onToggleScoring={() => handleToggleScoring(selectedCampaign)}
      onBuilder={() => setIsBuilderOpen(true)}
      onEdit={() => setFormMode('edit')}
      onDelete={() => handleDelete(selectedCampaign.id)}
    />
  );

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
          <Skeleton className="h-[28rem]" />
          <Skeleton className="hidden h-[28rem] lg:block" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4 hbm-reveal">
        <div>
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">Kampanye</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            <span className="font-bold tabular-nums text-on-surface">{activeCount}</span> aktif dari {campaigns.length} kampanye
            <span className="mx-2 text-outline-variant">•</span>
            <span className="font-bold tabular-nums text-on-surface">{totalApplicants.toLocaleString('id-ID')}</span> pelamar
          </p>
        </div>
        <Button icon="add" onClick={() => setFormMode('create')} className="max-sm:w-full">Buat kampanye</Button>
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-6">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="field flex-1 shadow-float">
              <span className="material-symbols-outlined field-icon">search</span>
              <input
                type="search"
                placeholder="Cari posisi atau departemen…"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="field-input min-h-11"
                aria-label="Cari kampanye"
              />
            </div>
            <SegmentedControl
              ariaLabel="Filter prioritas"
              value={statusFilter}
              onChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
              options={[{ value: 'all', label: 'Semua' }, { value: 'high', label: 'Tinggi' }, { value: 'medium', label: 'Sedang' }, { value: 'low', label: 'Rendah' }]}
              className="shadow-float sm:w-80"
            />
          </div>

          <div className="rounded-2xl bg-white shadow-float">
            <div className="flex items-center gap-3 border-b border-outline-variant/30 px-2 py-2 md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_8rem_6rem_8rem]">
              <label className="flex h-11 w-11 cursor-pointer items-center justify-center">
                <input type="checkbox" checked={allChecked} onChange={() => setSelectedIds(allChecked ? [] : filteredCampaigns.map((c) => c.id))} className="h-4 w-4 rounded accent-primary" aria-label="Pilih semua" />
              </label>
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">Kampanye</span>
              <span className="hidden text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:block">Dirilis</span>
              <span className="ml-auto text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:ml-0 md:text-right">Pelamar</span>
              <span className="hidden text-right text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:block">Prioritas</span>
            </div>

            {paginated.length === 0 ? (
              <EmptyState
                icon="qr_code_scanner"
                title={campaigns.length ? 'Tidak ada yang cocok' : 'Belum ada kampanye'}
                description={campaigns.length ? 'Coba kata kunci atau prioritas lain.' : 'Buat kampanye pertama untuk mendapatkan QR pendaftaran.'}
                action={!campaigns.length && <Button icon="add" onClick={() => setFormMode('create')}>Buat kampanye</Button>}
              />
            ) : (
              <ul className="p-1.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {paginated.map((camp, i) => {
                    const selected = selectedCampaign?.id === camp.id;
                    const checked = selectedIds.includes(camp.id);
                    const prio = PRIORITY[camp.priority] ?? PRIORITY.low;
                    const st = STATUS[camp.status];
                    return (
                      <motion.li
                        key={camp.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0, transition: { ...springSoft, delay: Math.min(i, 10) * 0.03 } }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        onClick={() => { setSelectedCampaign(camp); setMobileDetailOpen(true); }}
                        className={clsx(
                          'relative flex cursor-pointer items-center gap-3 rounded-xl py-2.5 pr-3 transition-colors md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_8rem_6rem_8rem] md:pr-2',
                          selected ? 'bg-primary/[0.06]' : checked ? 'bg-error/[0.04]' : 'hover:bg-primary/[0.03]',
                        )}
                      >
                        {selected && <motion.span layoutId="campaign-selected-bar" transition={springSnappy} className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary" />}
                        <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => setSelectedIds((prev) => (prev.includes(camp.id) ? prev.filter((x) => x !== camp.id) : [...prev, camp.id]))}
                            className="h-4 w-4 rounded accent-primary"
                            aria-label={`Pilih ${camp.title}`}
                          />
                        </label>
                        <div className="min-w-0 flex-1">
                          <p className={clsx('truncate text-[15px] md:text-sm', selected ? 'font-extrabold text-primary' : 'font-bold text-on-surface')}>{camp.title}</p>
                          <p className="truncate text-[13px] text-on-surface-variant md:text-sm">{[camp.department, camp.location].filter(Boolean).join(' · ')}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-2 md:hidden">
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${prio.className}`}>{prio.label}</span>
                            {st && <span className="flex items-center gap-1 text-xs text-on-surface-variant"><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{st.label}</span>}
                          </p>
                        </div>
                        <p className="hidden text-sm text-on-surface-variant md:block">{fmtDate(camp.launched_at)}</p>
                        <p className="text-right font-headline text-lg font-extrabold tabular-nums text-on-surface md:text-base">{camp.applicants_count || 0}</p>
                        <p className="hidden justify-end md:flex">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${prio.className}`}>{prio.label}</span>
                        </p>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-outline-variant/30 px-4 py-3">
                <p className="text-xs text-on-surface-variant">Halaman <span className="font-bold text-on-surface">{page}</span> dari {totalPages}</p>
                <div className="flex gap-1">
                  <button onClick={() => setCurrentPage(page - 1)} disabled={page === 1} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary disabled:opacity-30" aria-label="Halaman sebelumnya">
                    <span className="material-symbols-outlined">chevron_left</span>
                  </button>
                  <button onClick={() => setCurrentPage(page + 1)} disabled={page === totalPages} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary disabled:opacity-30" aria-label="Halaman berikutnya">
                    <span className="material-symbols-outlined">chevron_right</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Panel detail desktop */}
        <aside className="hidden lg:sticky lg:top-20 lg:block">
          <AnimatePresence mode="wait" initial={false}>
            {detail ? (
              <motion.div key={selectedCampaign!.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={springSoft}>
                {detail}
              </motion.div>
            ) : (
              <div className="rounded-2xl bg-white shadow-float">
                <EmptyState icon="touch_app" title="Pilih kampanye" description="Detail, QR pendaftaran, dan pengaturan akan tampil di sini." />
              </div>
            )}
          </AnimatePresence>
        </aside>
      </div>

      {/* Detail layar penuh di HP */}
      <AnimatePresence>
        {mobileDetailOpen && detail && (
          <motion.div className="fixed inset-0 z-50 overflow-y-auto bg-surface lg:hidden" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={springSoft}>
            <div className="sticky top-0 z-10 bg-surface/90 px-2 py-2 backdrop-blur">
              <button onClick={() => setMobileDetailOpen(false)} className="flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-bold text-on-surface-variant">
                <span className="material-symbols-outlined">arrow_back</span>
                Daftar kampanye
              </button>
            </div>
            <div className="px-3 pb-8">{detail}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Aksi massal melayang */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            className="fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.5rem)] z-40 flex items-center gap-3 rounded-2xl bg-inverse-surface px-4 py-3 text-inverse-on-surface shadow-float-hover md:inset-x-auto md:bottom-6 md:right-8 md:min-w-[24rem]"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={springSoft}
          >
            <span className="text-sm font-bold tabular-nums">{selectedIds.length} dipilih</span>
            <button onClick={() => setSelectedIds([])} className="min-h-9 px-2 text-sm font-semibold text-inverse-on-surface/70 underline underline-offset-2">Batal</button>
            <Button variant="danger" size="sm" icon="delete_sweep" loading={isDeletingBulk} onClick={handleBulkDelete} className="ml-auto">Hapus</Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Kuesioner */}
      <Sheet
        open={isBuilderOpen && !!selectedCampaign}
        onClose={() => setIsBuilderOpen(false)}
        size="2xl"
        title="Kuesioner kampanye"
        description={selectedCampaign ? `${selectedCampaign.title} · pertanyaan & logika lanjutan` : undefined}
      >
        {selectedCampaign && (
          <QuestionBuilder resourceId={selectedCampaign.id} resourceType="campaign" resourceScoringEnabled={selectedCampaign.is_scoring_enabled !== false} />
        )}
      </Sheet>

      {formMode && (
        <CampaignFormSheet
          key={formMode === 'edit' ? `edit-${selectedCampaign?.id}` : 'create'}
          open
          onClose={() => setFormMode(null)}
          campaign={formMode === 'edit' ? selectedCampaign : null}
          onSaved={(saved) => {
            if (formMode === 'edit' && selectedCampaign) {
              const updated = { ...selectedCampaign, ...saved } as Campaign;
              setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
              setSelectedCampaign(updated);
            } else {
              fetchCampaigns();
            }
          }}
        />
      )}
    </div>
  );
}

export default function KampanyePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-on-surface-variant">Memuat kampanye…</div>}>
      <CampaignList />
    </Suspense>
  );
}
