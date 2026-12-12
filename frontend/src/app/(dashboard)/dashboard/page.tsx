'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import echo from '@/lib/echo';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import CountUp from '@/components/ui/CountUp';
import SegmentedControl from '@/components/ui/SegmentedControl';
import StatusPill from '@/components/ui/StatusPill';
import Skeleton from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

interface Placement {
  id: number;
  title: string;
  department?: string;
  location?: string;
  applicants_count: number;
  priority?: string;
}

interface DashboardData {
  stats: {
    total_applicants: { value: number; trend: string };
    qualified_candidates: { value: number; match_rate: number };
    rejected: { value: number; trend: string };
    active_campaigns: { value: number };
    avg_score: { value: number };
    high_score: { value: number };
  };
  velocity: { date: string; day: string; count: number }[];
  monthly_summary: { month: string; count: number; qualified: number }[];
  status_pipeline: { [key: string]: number };
  recent_applicants: { id: number; name: string; role: string; status: string; time_ago: string; initials: string }[];
  device_breakdown: { [key: string]: number };
  priority_placements: Placement[];
}

// Warna dipakai hanya untuk MAKNA (status/kategori), selaras design system brand.
const PIPELINE: { key: string; label: string; color: string }[] = [
  { key: 'Pending', label: 'Baru', color: '#005ac2' },
  { key: 'Interviewing', label: 'Interview', color: '#eda100' },
  { key: 'Qualified', label: 'Diterima', color: '#1b6d2f' },
  { key: 'Rejected', label: 'Ditolak', color: '#ba1a1a' },
];
const DEVICE_COLORS: Record<string, string> = { Mobile: '#2a78d6', Desktop: '#1baf7a', Tablet: '#4a3aa7', Unknown: '#94a3b8' };
const DEVICE_LABELS: Record<string, string> = { Mobile: 'Ponsel', Desktop: 'Komputer', Tablet: 'Tablet', Unknown: 'Lainnya' };
const SERIES_PRIMARY = '#005ac2';
const SERIES_QUALIFIED = '#1baf7a';
const PRIORITY: Record<string, { label: string; className: string }> = {
  high: { label: 'Prioritas tinggi', className: 'text-error ring-error/25' },
  medium: { label: 'Sedang', className: 'text-amber-800 ring-amber-300/70' },
  low: { label: 'Rendah', className: 'text-on-surface-variant ring-outline-variant/50' },
};

interface TooltipEntry { color?: string; name?: string; value?: number }
const ChartTooltip = ({ active, payload, label }: { active?: boolean; payload?: TooltipEntry[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-inverse-surface px-4 py-2.5 text-xs text-inverse-on-surface shadow-2xl">
      <p className="mb-1 font-bold">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="flex items-center gap-2 font-medium">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.name}: <span className="font-bold">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam';
};

const trendTone = (t: string) =>
  t.trim().startsWith('-') ? 'bg-error/10 text-error' : /^\+?\d/.test(t.trim()) && !/^\+?0%?$/.test(t.trim()) ? 'bg-success/10 text-success' : 'bg-primary/8 text-on-surface-variant';

/** Kartu melayang dengan masuk bertahap. */
function Panel({ className = '', delay = 0, children }: { className?: string; delay?: number; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl bg-white p-5 shadow-float md:p-6 ${className}`}
    >
      {children}
    </motion.section>
  );
}

function PanelHead({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="font-headline text-lg font-extrabold text-on-surface">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-on-surface-variant">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export default function BerandaPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('monthly');

  useEffect(() => {
    const fetchDashboard = async (showLoading = true) => {
      if (showLoading) setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/dashboard`, {
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (result.status === 'success') setData(result.data);
      } catch (error) {
        console.error('Gagal mengambil data dashboard:', error);
      } finally {
        if (showLoading) setLoading(false);
      }
    };

    fetchDashboard();

    if (echo) {
      const channel = echo.channel('applicants');
      const refresh = () => fetchDashboard(false);
      channel.listen('.applicant.applied', refresh);
      channel.listen('ApplicantSubmitted', refresh);
      return () => {
        channel.stopListening('.applicant.applied', refresh);
        channel.stopListening('ApplicantSubmitted', refresh);
      };
    }
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 lg:grid-cols-5">
          <Skeleton className="h-52 lg:col-span-3" />
          <Skeleton className="h-52 lg:col-span-2" />
        </div>
        <Skeleton className="h-20" />
        <Skeleton className="h-80" />
      </div>
    );
  }

  const stats = data?.stats;
  const pipeline = PIPELINE.map((p) => ({ ...p, value: data?.status_pipeline?.[p.key] ?? 0 }));
  const pipelineTotal = pipeline.reduce((sum, p) => sum + p.value, 0);
  const deviceData = Object.entries(data?.device_breakdown || {}).map(([name, value]) => ({ name, value }));
  const totalDevices = deviceData.reduce((sum, d) => sum + d.value, 0);
  const trend = stats?.total_applicants.trend || '+0%';

  const metrics = [
    { label: 'Kampanye aktif', value: stats?.active_campaigns.value || 0, href: '/dashboard/campaigns' },
    { label: 'Rata-rata skor', value: stats?.avg_score?.value || 0 },
    { label: 'Skor tertinggi', value: stats?.high_score?.value || 0 },
    { label: 'Tingkat lolos', value: stats?.qualified_candidates.match_rate || 0, suffix: '%' },
  ];

  return (
    <div className="space-y-5 md:space-y-6">
      {/* Header */}
      <header className="hbm-reveal">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success/60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
          </span>
          Realtime
        </p>
        <h1 className="mt-1 font-headline text-3xl font-extrabold tracking-tight text-on-surface" suppressHydrationWarning>
          {greeting()} 👋
        </h1>
        <p className="mt-1 text-sm text-on-surface-variant">Ini ringkasan rekrutmen Anda hari ini.</p>
      </header>

      {/* Bento: hero KPI (lebar) + pipeline (sempit) — ukuran & isi berbeda, bukan kartu kembar */}
      <div className="grid gap-4 md:gap-5 lg:grid-cols-5">
        <Panel className="relative flex flex-col overflow-hidden lg:col-span-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-on-surface-variant">Total pelamar</p>
              <p className="mt-1 font-headline text-6xl font-extrabold leading-none tracking-tight text-on-surface">
                <CountUp value={stats?.total_applicants.value || 0} />
              </p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${trendTone(trend)}`} title="Dibanding periode sebelumnya">
              {trend}
            </span>
          </div>
          <div className="-mx-5 -mb-5 mt-4 h-24 flex-1 md:-mx-6 md:-mb-6 lg:min-h-24">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.velocity || []} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={SERIES_PRIMARY} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={SERIES_PRIMARY} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: SERIES_PRIMARY, strokeOpacity: 0.3 }} />
                <Area type="monotone" dataKey="count" name="Pelamar" stroke={SERIES_PRIMARY} strokeWidth={2.5} fill="url(#spark)" animationDuration={1200} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="pointer-events-none absolute bottom-3 right-5 text-[11px] font-semibold text-outline md:right-6">30 hari terakhir</p>
        </Panel>

        <Panel className="lg:col-span-2" delay={0.08}>
          <PanelHead title="Pipeline" subtitle={`${pipelineTotal.toLocaleString('id-ID')} pelamar dalam proses`} />
          {/* Satu batang bertumpuk: proporsi tiap status terlihat sekilas */}
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-primary/8">
            {pipeline.map((p, i) =>
              p.value > 0 ? (
                <motion.div
                  key={p.key}
                  className="h-full origin-left"
                  style={{ width: `${(p.value / Math.max(pipelineTotal, 1)) * 100}%`, backgroundColor: p.color }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.8, delay: 0.25 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                  title={`${p.label}: ${p.value}`}
                />
              ) : null,
            )}
          </div>
          <ul className="mt-4 divide-y divide-outline-variant/25">
            {pipeline.map((p) => (
              <li key={p.key} className="flex items-center gap-3 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="flex-1 text-sm text-on-surface-variant">{p.label}</span>
                <span className="font-headline text-base font-extrabold tabular-nums text-on-surface">{p.value.toLocaleString('id-ID')}</span>
                <span className="w-10 text-right text-xs tabular-nums text-outline">{pipelineTotal ? Math.round((p.value / pipelineTotal) * 100) : 0}%</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Strip metrik — satu wadah dengan pemisah, dibaca sebaris */}
      <motion.dl
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-outline-variant/30 shadow-float md:grid-cols-4"
      >
        {metrics.map((m) => {
          const body = (
            <>
              <dt className="text-xs font-semibold text-on-surface-variant">{m.label}</dt>
              <dd className="mt-1 font-headline text-2xl font-extrabold text-on-surface">
                <CountUp value={m.value} suffix={m.suffix} />
              </dd>
            </>
          );
          return m.href ? (
            <Link key={m.label} href={m.href} className="group bg-white px-5 py-4 transition-colors hover:bg-primary/[0.03]">
              {body}
            </Link>
          ) : (
            <div key={m.label} className="bg-white px-5 py-4">{body}</div>
          );
        })}
      </motion.dl>

      {/* Tren */}
      <Panel delay={0.2}>
        <PanelHead
          title="Tren pelamar"
          subtitle={chartMode === 'monthly' ? 'Pelamar & yang diterima per bulan' : 'Pendaftar harian, 30 hari terakhir'}
          action={
            <SegmentedControl
              ariaLabel="Rentang grafik"
              value={chartMode}
              onChange={setChartMode}
              options={[{ value: 'monthly', label: '6 bulan' }, { value: 'daily', label: '30 hari' }]}
              className="w-44 shrink-0"
            />
          }
        />
        <div className="h-64 md:h-72">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'monthly' ? (
              <BarChart data={data?.monthly_summary || []} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#c3c6cf" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#43474e' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#43474e' }} axisLine={false} tickLine={false} width={32} allowDecimals={false} />
                <Tooltip cursor={{ fill: '#005ac2', fillOpacity: 0.05 }} content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} iconType="circle" iconSize={8} />
                <Bar dataKey="count" name="Pelamar" fill={SERIES_PRIMARY} radius={[6, 6, 0, 0]} maxBarSize={36} animationDuration={800} />
                <Bar dataKey="qualified" name="Diterima" fill={SERIES_QUALIFIED} radius={[6, 6, 0, 0]} maxBarSize={36} animationDuration={800} />
              </BarChart>
            ) : (
              <AreaChart data={data?.velocity || []}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={SERIES_PRIMARY} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={SERIES_PRIMARY} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#c3c6cf" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#43474e' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
                <YAxis tick={{ fontSize: 12, fill: '#43474e' }} axisLine={false} tickLine={false} width={30} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="count" name="Pelamar" stroke={SERIES_PRIMARY} strokeWidth={2.5} fill="url(#colorCount)" dot={false} activeDot={{ r: 6, fill: SERIES_PRIMARY, stroke: '#fff', strokeWidth: 3 }} animationDuration={800} />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* Pelamar terbaru (lebih sering dibuka) + kampanye aktif */}
      <div className="grid gap-4 md:gap-5 lg:grid-cols-5">
        <Panel className="lg:col-span-3" delay={0.26}>
          <PanelHead
            title="Pelamar terbaru"
            subtitle="Baru saja mendaftar"
            action={<Link href="/dashboard/applicants" className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-bold text-primary hover:text-primary-dim">Semua <span className="material-symbols-outlined text-[18px]">arrow_forward</span></Link>}
          />
          {(data?.recent_applicants || []).length > 0 ? (
            <ul className="-mx-2 divide-y divide-outline-variant/20">
              {data!.recent_applicants.map((t, i) => (
                <motion.li key={t.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.05 }}>
                  <Link href={`/dashboard/applicants?focus=${t.id}`} className="group flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-primary/[0.03]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-extrabold text-primary">{t.initials}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-on-surface group-hover:text-primary md:text-base">{t.name}</span>
                      <span className="block truncate text-[13px] text-on-surface-variant md:text-sm">{t.role} · {t.time_ago}</span>
                    </span>
                    <StatusPill status={t.status} />
                  </Link>
                </motion.li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="person_search" title="Belum ada pelamar" description="Bagikan QR kampanye untuk mulai menerima lamaran." />
          )}
        </Panel>

        <Panel className="lg:col-span-2" delay={0.32}>
          <PanelHead
            title="Kampanye aktif"
            action={<Link href="/dashboard/campaigns" className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-bold text-primary hover:text-primary-dim">Kelola <span className="material-symbols-outlined text-[18px]">arrow_forward</span></Link>}
          />
          {(data?.priority_placements || []).length > 0 ? (
            <ul className="-mx-2 divide-y divide-outline-variant/20">
              {data!.priority_placements.map((job) => {
                const prio = PRIORITY[job.priority || ''];
                return (
                  <li key={job.id}>
                    <Link href={`/dashboard/applicants?campaign=${encodeURIComponent(job.title)}`} className="group flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-primary/[0.03]">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold text-on-surface group-hover:text-primary md:text-base">{job.title}</span>
                        <span className="mt-0.5 flex items-center gap-2 truncate text-[13px] text-on-surface-variant md:text-sm">
                          {[job.department, job.location].filter(Boolean).join(' · ') || '-'}
                          {prio && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${prio.className}`}>{prio.label}</span>}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block font-headline text-xl font-extrabold tabular-nums text-on-surface">{job.applicants_count}</span>
                        <span className="block text-[11px] text-outline">pelamar</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon="qr_code_scanner"
              title="Belum ada kampanye aktif"
              action={<Link href="/dashboard/campaigns?create=true" className="text-sm font-bold text-primary hover:underline">Buat kampanye</Link>}
            />
          )}
        </Panel>
      </div>

      {/* Sumber perangkat */}
      <Panel delay={0.38}>
        <PanelHead title="Perangkat pelamar" subtitle="Dari mana kandidat membuka form pendaftaran" />
        {totalDevices > 0 ? (
          <>
            <div className="mb-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-primary/8">
              {deviceData.map((item, i) => (
                <motion.div
                  key={item.name}
                  className="h-full origin-left"
                  style={{ width: `${(item.value / totalDevices) * 100}%`, backgroundColor: DEVICE_COLORS[item.name] || '#94a3b8' }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.8, delay: 0.45 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  title={`${DEVICE_LABELS[item.name] ?? item.name}: ${item.value}`}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {deviceData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded" style={{ backgroundColor: DEVICE_COLORS[item.name] || '#94a3b8' }} />
                  <span className="text-on-surface-variant">{DEVICE_LABELS[item.name] ?? item.name}</span>
                  <span className="font-bold tabular-nums text-on-surface">{item.value}</span>
                  <span className="text-xs text-outline">({Math.round((item.value / totalDevices) * 100)}%)</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="py-4 text-center text-sm text-on-surface-variant">Belum ada data perangkat.</p>
        )}
      </Panel>
    </div>
  );
}
