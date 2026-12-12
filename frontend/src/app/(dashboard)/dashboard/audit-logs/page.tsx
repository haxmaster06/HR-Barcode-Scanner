'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import SessionTimeline from '@/components/dashboard/SessionTimeline';
import echo from '@/lib/echo';
import { springSoft } from '@/lib/motion';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import SegmentedControl from '@/components/ui/SegmentedControl';
import CountUp from '@/components/ui/CountUp';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useConfirm } from '@/components/ui/ConfirmProvider';

interface AuditLog {
  id: number;
  created_at: string;
  event_type: string;
  ip_address?: string;
  device_type?: string;
  session_id: string;
  campaign?: { title: string };
}

interface HeatPoint { date: string; hour: number; count: number }

interface AuditStats {
  total_views: number;
  total_started: number;
  total_submitted: number;
  conversion_rate: number;
  traffic_heatmap?: HeatPoint[];
}

/** Label & warna semantik event: info=primary, proses=amber, berhasil=hijau, gagal=merah. */
const EVENTS: Record<string, { label: string; className: string; icon: string }> = {
  qr_scan: { label: 'Scan QR', className: 'bg-primary/8 text-primary ring-primary/20', icon: 'qr_code_scanner' },
  campaign_view: { label: 'Dilihat', className: 'bg-primary/8 text-primary ring-primary/20', icon: 'visibility' },
  form_start: { label: 'Mulai isi form', className: 'bg-amber-50 text-amber-800 ring-amber-300/60', icon: 'edit_note' },
  submission_success: { label: 'Berhasil kirim', className: 'bg-success/8 text-success ring-success/25', icon: 'check_circle' },
  submission_failed: { label: 'Gagal kirim', className: 'bg-error/8 text-error ring-error/20', icon: 'error' },
  file_upload_error: { label: 'Upload gagal', className: 'bg-error/8 text-error ring-error/20', icon: 'cloud_off' },
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, Accept: 'application/json' });

function EventPill({ type }: { type: string }) {
  const e = EVENTS[type] ?? { label: type.replace(/_/g, ' '), className: 'bg-white text-on-surface-variant ring-outline-variant/50', icon: 'bolt' };
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${e.className}`}>
      <span className="material-symbols-outlined text-[14px]">{e.icon}</span>
      {e.label}
    </span>
  );
}

export default function AuditLogsPage() {
  const confirm = useConfirm();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<AuditStats>({ total_views: 0, total_started: 0, total_submitted: 0, conversion_rate: 0 });

  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filters
  const [campaignId, setCampaignId] = useState('');
  const [eventType, setEventType] = useState('');
  const [dateRange, setDateRange] = useState('7'); // days
  const [campaignsList, setCampaignsList] = useState<{ id: number; title: string }[]>([]);

  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const fetchStats = async () => {
    try {
      const url = new URL(`${API}/api/audit-logs/stats`);
      if (campaignId) url.searchParams.append('campaign_id', campaignId);
      url.searchParams.append('days', dateRange);
      const res = await fetch(url.toString(), { headers: headers() });
      const data = await res.json();
      if (data.status === 'success') setStats(data.data);
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const fetchLogs = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const url = new URL(`${API}/api/audit-logs`);
      url.searchParams.append('page', page.toString());
      if (campaignId) url.searchParams.append('campaign_id', campaignId);
      if (eventType) url.searchParams.append('event_type', eventType);
      const res = await fetch(url.toString(), { headers: headers() });
      const resData = await res.json();
      if (resData.status === 'success') {
        const paginator = resData.data;
        setLogs(paginator.data || []);
        setTotalPages(paginator.last_page || 1);
        setTotalItems(paginator.total || 0);
      }
    } catch (err) {
      console.error('Failed to fetch logs', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetch(`${API}/api/campaigns`, { headers: headers() })
      .then((res) => res.json())
      .then((data) => { if (data.status === 'success') setCampaignsList(data.data); })
      .catch((err) => console.error('Failed to fetch campaigns', err));
  }, []);

  useEffect(() => {
    fetchStats();
    fetchLogs(true);

    // Real-time WebSockets via Laravel Echo
    if (echo) {
      const channel = echo.channel('audit-logs');
      const handleAuditLogCreated = () => {
        fetchStats();
        fetchLogs(false);
      };
      channel.listen('AuditLogCreated', handleAuditLogCreated);
      return () => {
        channel.stopListening('AuditLogCreated', handleAuditLogCreated);
        echo?.leaveChannel('audit-logs');
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, campaignId, eventType, dateRange]);

  const handleDeleteSingle = async (logId: number) => {
    if (!(await confirm({ title: 'Hapus log ini?', message: 'Catatan aktivitas ini akan dihapus permanen.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    try {
      const res = await fetch(`${API}/api/audit-logs/${logId}`, { method: 'DELETE', headers: headers() });
      if (res.ok) {
        setSelectedIds((prev) => prev.filter((x) => x !== logId));
        fetchStats();
        fetchLogs(false);
        toast.success('Log dihapus.');
      } else {
        toast.error('Gagal menghapus log.');
      }
    } catch (err) {
      console.error('Delete failed', err);
      toast.error('Koneksi gagal.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!(await confirm({ title: `Hapus ${selectedIds.length} log?`, message: 'Catatan aktivitas terpilih akan dihapus permanen.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    try {
      const res = await fetch(`${API}/api/audit-logs/bulk-delete`, {
        method: 'POST',
        headers: { ...headers(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (res.ok) {
        toast.success(`${selectedIds.length} log dihapus.`);
        setSelectedIds([]);
        fetchStats();
        fetchLogs(false);
      } else {
        toast.error('Gagal menghapus log.');
      }
    } catch (err) {
      console.error('Bulk delete failed', err);
      toast.error('Koneksi gagal.');
    }
  };

  const toggleOne = (logId: number) =>
    setSelectedIds((prev) => (prev.includes(logId) ? prev.filter((x) => x !== logId) : [...prev, logId]));
  const allChecked = logs.length > 0 && selectedIds.length === logs.length;

  // Funnel: tiap tahap relatif terhadap tahap pertama; selisih antar tahap = yang berhenti.
  const funnel = [
    { label: 'Dilihat / scan QR', value: stats.total_views, icon: 'visibility' },
    { label: 'Mulai isi form', value: stats.total_started, icon: 'edit_note' },
    { label: 'Berhasil kirim', value: stats.total_submitted, icon: 'how_to_reg' },
  ];
  const top = Math.max(stats.total_views, 1);

  const heat = (() => {
    const points = stats.traffic_heatmap ?? [];
    if (points.length === 0) return null;
    const dates = Array.from(new Set(points.map((d) => d.date))).sort();
    const maxCount = Math.max(...points.map((d) => d.count), 1);
    return { dates, maxCount, get: (date: string, h: number) => points.find((d) => d.date === date && d.hour === h)?.count ?? 0 };
  })();

  return (
    <div className="space-y-5 md:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 hbm-reveal">
        <div>
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">Audit Log</h1>
          <p className="mt-1 text-sm text-on-surface-variant">Jejak kandidat dari scan QR sampai lamaran terkirim — realtime.</p>
        </div>
        <SegmentedControl
          ariaLabel="Rentang waktu"
          value={dateRange}
          onChange={(v) => { setDateRange(v); setPage(1); }}
          options={[{ value: '1', label: 'Hari ini' }, { value: '7', label: '7 hari' }, { value: '30', label: '30 hari' }]}
          className="w-full shadow-float sm:w-72"
        />
      </header>

      {/* Funnel konversi — satu visual, bukan 4 kartu kembar */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="grid gap-6 rounded-2xl bg-white p-5 shadow-float md:grid-cols-[minmax(0,1fr)_13rem] md:p-6"
      >
        <ol className="space-y-4">
          {funnel.map((f, i) => {
            const prev = i > 0 ? funnel[i - 1].value : null;
            const drop = prev ? Math.round(((prev - f.value) / Math.max(prev, 1)) * 100) : null;
            return (
              <li key={f.label}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-semibold text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-primary">{f.icon}</span>
                    {f.label}
                  </span>
                  <span className="flex items-baseline gap-2">
                    {drop !== null && drop > 0 && <span className="text-xs font-semibold text-error">−{drop}%</span>}
                    <span className="font-headline text-xl font-extrabold tabular-nums text-on-surface"><CountUp value={f.value} /></span>
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-primary/8">
                  <motion.div
                    className="h-full origin-left rounded-full bg-primary"
                    style={{ opacity: 1 - i * 0.22 }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: f.value / top }}
                    transition={{ duration: 0.9, delay: 0.2 + i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-col justify-center rounded-2xl bg-primary px-5 py-5 text-on-primary shadow-lg shadow-primary/25">
          <p className="text-sm font-semibold opacity-85">Tingkat konversi</p>
          <p className="mt-1 font-headline text-5xl font-extrabold leading-none"><CountUp value={stats.conversion_rate} suffix="%" /></p>
          <p className="mt-2 text-xs opacity-80">pengunjung yang akhirnya mengirim lamaran</p>
        </div>
      </motion.section>

      {/* Heatmap trafik */}
      {heat && (
        <section className="rounded-2xl bg-white p-5 shadow-float md:p-6">
          <h2 className="font-headline text-lg font-extrabold text-on-surface">Jam ramai</h2>
          <p className="mb-4 text-sm text-on-surface-variant">Semakin pekat, semakin banyak aktivitas kandidat pada jam itu.</p>
          <div className="-mx-5 overflow-x-auto px-5 md:-mx-6 md:px-6">
            <div className="flex min-w-max gap-2">
              <div className="flex flex-col gap-1 pr-2">
                <div className="h-6" />
                {Array.from({ length: 24 }, (_, h) => (
                  <div key={h} className="flex h-6 w-11 items-center justify-end text-[11px] font-semibold tabular-nums text-outline">
                    {h.toString().padStart(2, '0')}:00
                  </div>
                ))}
              </div>
              <div className="flex flex-1 gap-1">
                {heat.dates.map((date) => (
                  <div key={date} className="flex min-w-10 max-w-16 flex-1 flex-col gap-1">
                    <div className="flex h-6 items-center justify-center whitespace-nowrap px-1 text-[11px] font-semibold text-on-surface-variant">
                      {format(new Date(date), 'dd MMM', { locale: id })}
                    </div>
                    {Array.from({ length: 24 }, (_, h) => {
                      const count = heat.get(date, h);
                      return (
                        <div
                          key={h}
                          className="group relative h-6 w-full cursor-help rounded-[5px] bg-primary transition-transform hover:scale-110 hover:ring-2 hover:ring-primary/40"
                          style={{ opacity: count === 0 ? 0.05 : Math.max(0.18, count / heat.maxCount) }}
                        >
                          <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-lg bg-inverse-surface px-2 py-1 text-[11px] text-inverse-on-surface opacity-0 transition-opacity group-hover:opacity-100">
                            {count} aktivitas · {h.toString().padStart(2, '0')}:00
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filter + daftar */}
      <section className="rounded-2xl bg-white shadow-float">
        <div className="grid gap-3 border-b border-outline-variant/30 p-4 sm:grid-cols-2">
          <Select
            ariaLabel="Kampanye"
            value={campaignId}
            onChange={(v) => { setCampaignId(v); setPage(1); }}
            options={[{ value: '', label: 'Semua kampanye' }, ...campaignsList.map((c) => ({ value: String(c.id), label: c.title }))]}
          />
          <Select
            ariaLabel="Jenis event"
            value={eventType}
            onChange={(v) => { setEventType(v); setPage(1); }}
            options={[{ value: '', label: 'Semua event' }, ...Object.entries(EVENTS).filter(([k]) => k !== 'file_upload_error').map(([value, e]) => ({ value, label: e.label }))]}
          />
        </div>

        {/* Header kolom (desktop) */}
        <div className="hidden grid-cols-[3rem_9rem_minmax(0,1fr)_10rem_11rem_6.5rem] items-center gap-3 border-b border-outline-variant/30 px-2 py-2.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:grid">
          <label className="flex h-11 w-11 cursor-pointer items-center justify-center">
            <input type="checkbox" className="h-4 w-4 rounded accent-primary" checked={allChecked} onChange={() => setSelectedIds(allChecked ? [] : logs.map((l) => l.id))} aria-label="Pilih semua" />
          </label>
          <span>Waktu</span>
          <span>Kampanye</span>
          <span>Event</span>
          <span>Perangkat</span>
          <span className="text-right">Aksi</span>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : logs.length === 0 ? (
          <EmptyState icon="manage_search" title="Belum ada aktivitas" description="Coba ubah kampanye, jenis event, atau rentang waktu." />
        ) : (
          <ul className="divide-y divide-outline-variant/20 p-1.5 md:p-0">
            {logs.map((log, i) => {
              const checked = selectedIds.includes(log.id);
              const d = new Date(log.created_at);
              return (
                <motion.li
                  key={log.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 12) * 0.025 }}
                  className={`flex items-center gap-3 px-1 py-2.5 md:grid md:grid-cols-[3rem_9rem_minmax(0,1fr)_10rem_11rem_6.5rem] md:px-2 ${checked ? 'bg-error/[0.04]' : ''}`}
                >
                  <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
                    <input type="checkbox" className="h-4 w-4 rounded accent-primary" checked={checked} onChange={() => toggleOne(log.id)} aria-label="Pilih log" />
                  </label>

                  {/* HP: blok ringkas; desktop: kolom */}
                  <div className="min-w-0 flex-1 md:contents">
                    <div className="hidden md:block">
                      <p className="text-sm font-bold text-on-surface">{format(d, 'dd MMM yyyy', { locale: id })}</p>
                      <p className="text-xs tabular-nums text-on-surface-variant">{format(d, 'HH:mm:ss')}</p>
                    </div>
                    <p className="truncate text-[15px] font-semibold text-on-surface md:text-sm">{log.campaign?.title || '—'}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 md:mt-0">
                      <EventPill type={log.event_type} />
                      <span className="text-xs text-outline md:hidden">{format(d, 'dd MMM, HH:mm', { locale: id })}</span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 truncate text-xs text-on-surface-variant md:mt-0">
                      <span className="material-symbols-outlined text-[16px]">{log.device_type === 'mobile' ? 'smartphone' : 'computer'}</span>
                      <span className="capitalize">{log.device_type || '-'}</span>
                      <span className="truncate font-mono text-outline">· {log.ip_address}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-1">
                    <button
                      onClick={() => setSelectedSessionId(log.session_id)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-primary transition-colors hover:bg-primary/8"
                      title="Lihat perjalanan sesi"
                      aria-label="Lihat perjalanan sesi"
                    >
                      <span className="material-symbols-outlined text-[20px]">timeline</span>
                    </button>
                    <button
                      onClick={() => handleDeleteSingle(log.id)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-error/8 hover:text-error"
                      title="Hapus log"
                      aria-label="Hapus log"
                    >
                      <span className="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}

        {!loading && totalItems > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-outline-variant/30 px-4 py-3">
            <p className="text-xs text-on-surface-variant">
              <span className="font-bold tabular-nums text-on-surface">{(page - 1) * 15 + 1}–{Math.min(page * 15, totalItems)}</span> dari <span className="font-bold tabular-nums text-on-surface">{totalItems}</span>
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(page - 1)} disabled={page === 1} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary disabled:opacity-30" aria-label="Halaman sebelumnya">
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <span className="px-2 text-sm font-semibold tabular-nums">{page} / {totalPages}</span>
              <button onClick={() => setPage(page + 1)} disabled={page === totalPages} className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant hover:bg-primary/5 hover:text-primary disabled:opacity-30" aria-label="Halaman berikutnya">
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </section>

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
            <Button variant="danger" size="sm" icon="delete_sweep" onClick={handleBulkDelete} className="ml-auto">Hapus</Button>
          </motion.div>
        )}
      </AnimatePresence>

      <SessionTimeline isOpen={!!selectedSessionId} sessionId={selectedSessionId} onClose={() => setSelectedSessionId('')} />
    </div>
  );
}
