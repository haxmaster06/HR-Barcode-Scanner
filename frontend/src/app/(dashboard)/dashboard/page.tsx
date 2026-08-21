'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import echo from '@/lib/echo';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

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
  priority_placements: any[];
}

// Warna dipakai hanya untuk MAKNA (status/kategori), selaras design system brand.
const STATUS_COLORS: Record<string, string> = { Pending: '#005ac2', Interviewing: '#eda100', Qualified: '#1b6d2f', Rejected: '#ba1a1a' };
const DEVICE_COLORS: Record<string, string> = { Mobile: '#2a78d6', Desktop: '#1baf7a', Tablet: '#4a3aa7', Unknown: '#94a3b8' };
const SERIES_PRIMARY = '#005ac2';
const SERIES_QUALIFIED = '#1baf7a';

const STATUS_CHIP: Record<string, string> = {
  pending: 'bg-primary/10 text-primary',
  interviewing: 'bg-amber-500/10 text-amber-600',
  qualified: 'bg-success/10 text-success',
  rejected: 'bg-error/10 text-error',
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-xl shadow-2xl text-xs">
        <p className="font-bold mb-1">{label}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} className="font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}: <span className="font-bold">{entry.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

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
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        const result = await response.json();
        if (result.status === 'success') {
          setData(result.data);
        }
      } catch (error) {
        console.error('Gagal mengambil data dashboard:', error);
      } finally {
        if (showLoading) setLoading(false);
      }
    };

    fetchDashboard();

    if (echo) {
      const channel = echo.channel('applicants');
      const handleApplicantApplied = () => fetchDashboard(false);
      const handleApplicantSubmitted = () => fetchDashboard(false);

      channel.listen('.applicant.applied', handleApplicantApplied);
      channel.listen('ApplicantSubmitted', handleApplicantSubmitted);

      return () => {
        channel.stopListening('.applicant.applied', handleApplicantApplied);
        channel.stopListening('ApplicantSubmitted', handleApplicantSubmitted);
      };
    }
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div>
          <div className="h-9 bg-surface-container-high rounded-lg w-72 mb-2"></div>
          <div className="h-4 bg-surface-container rounded-lg w-96"></div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-surface-container-lowest rounded-2xl p-5 h-32 border border-outline-variant/10"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl h-80 border border-outline-variant/10"></div>
          <div className="bg-surface-container-lowest rounded-2xl h-80 border border-outline-variant/10"></div>
        </div>
      </div>
    );
  }

  const statusData = Object.entries(data?.status_pipeline || {}).map(([name, value]) => ({ name, value }));
  const totalStatus = statusData.reduce((sum, d) => sum + d.value, 0);

  const deviceData = Object.entries(data?.device_breakdown || {}).map(([name, value]) => ({ name, value }));
  const totalDevices = deviceData.reduce((sum, d) => sum + d.value, 0);

  const trendTone = (t: string) =>
    t.trim().startsWith('-') ? 'bg-error/10 text-error'
      : /^\+?\d/.test(t.trim()) ? 'bg-success/10 text-success'
        : 'bg-surface-container-high text-on-surface-variant';

  const stats = [
    { title: 'Total Pelamar', value: data?.stats.total_applicants.value || 0, trend: data?.stats.total_applicants.trend || '+0%', icon: 'group', accent: 'text-primary', tint: 'bg-primary/10' },
    { title: 'Terkualifikasi', value: data?.stats.qualified_candidates.value || 0, trend: `${data?.stats.qualified_candidates.match_rate || 0}% Match`, icon: 'verified', accent: 'text-success', tint: 'bg-success/10' },
    { title: 'Ditolak', value: data?.stats.rejected.value || 0, trend: data?.stats.rejected.trend || '+0%', icon: 'person_off', accent: 'text-error', tint: 'bg-error/10' },
    { title: 'Kampanye Aktif', value: data?.stats.active_campaigns.value || 0, trend: 'Berjalan', icon: 'campaign', accent: 'text-primary', tint: 'bg-primary/10' },
    { title: 'Rata-rata Skor', value: data?.stats?.avg_score?.value || 0, trend: 'Keseluruhan', icon: 'analytics', accent: 'text-primary', tint: 'bg-primary/10' },
    { title: 'Skor Tertinggi', value: data?.stats?.high_score?.value || 0, trend: 'Top', icon: 'military_tech', accent: 'text-tertiary', tint: 'bg-tertiary/10' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 hbm-reveal">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success/60"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">Live · Realtime</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-headline font-extrabold text-on-surface tracking-tight">
            Ringkasan Performa
          </h1>
          <p className="text-on-surface-variant text-sm mt-1">
            Aktivitas terbaru pada kampanye rekrutmen Anda.
          </p>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((stat, i) => (
          <div
            key={stat.title}
            style={{ animationDelay: `${i * 60}ms` }}
            className="group bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/12 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5 transition-all duration-300 hbm-reveal"
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`w-11 h-11 rounded-xl ${stat.tint} flex items-center justify-center`}>
                <span className={`material-symbols-outlined text-xl ${stat.accent}`}>{stat.icon}</span>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${trendTone(stat.trend)}`}>
                {stat.trend}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1">{stat.title}</p>
            <p className="text-3xl font-extrabold text-on-surface font-headline tabular-nums">{stat.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/12">
          <div className="flex items-center justify-between mb-6 gap-3">
            <div>
              <h4 className="font-headline font-bold text-lg text-on-surface">Tren Pelamar</h4>
              <p className="text-xs text-on-surface-variant mt-0.5">Volume pendaftaran kandidat</p>
            </div>
            <div className="flex bg-surface-container rounded-xl p-1 gap-1 shrink-0">
              {(['daily', 'monthly'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setChartMode(mode)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 ${chartMode === mode ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  {mode === 'daily' ? '30 Hari' : '6 Bulan'}
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'monthly' ? (
                <BarChart data={data?.monthly_summary || []} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#c3c6cf" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#43474e' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#43474e' }} axisLine={false} tickLine={false} width={35} allowDecimals={false} />
                  <Tooltip cursor={{ fill: '#005ac2', fillOpacity: 0.05 }} content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} iconType="circle" iconSize={8} />
                  <Bar dataKey="count" name="Total Pelamar" fill={SERIES_PRIMARY} radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={700} />
                  <Bar dataKey="qualified" name="Terkualifikasi" fill={SERIES_QUALIFIED} radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={700} />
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
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#43474e' }} axisLine={false} tickLine={false} interval={2} />
                  <YAxis tick={{ fontSize: 11, fill: '#43474e' }} axisLine={false} tickLine={false} width={30} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Pelamar"
                    stroke={SERIES_PRIMARY}
                    strokeWidth={2.5}
                    fill="url(#colorCount)"
                    dot={{ r: 3, fill: SERIES_PRIMARY, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: SERIES_PRIMARY, stroke: '#fff', strokeWidth: 3 }}
                    animationDuration={700}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Pipeline Donut */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/12">
          <h4 className="font-headline font-bold text-lg text-on-surface mb-1">Pipeline Status</h4>
          <p className="text-xs text-on-surface-variant mb-4">Distribusi pelamar saat ini</p>
          <div className="h-[240px] relative">
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-extrabold text-on-surface font-headline tabular-nums">{totalStatus}</span>
              <span className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider">Total</span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" paddingAngle={3} dataKey="value" strokeWidth={0} animationDuration={700}>
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0];
                      const pct = totalStatus > 0 ? Math.round(((d.value as number) / totalStatus) * 100) : 0;
                      return (
                        <div className="bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-xl shadow-2xl text-xs">
                          <p className="font-bold">{d.name}</p>
                          <p className="opacity-80">{d.value} pelamar ({pct}%)</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2.5 mt-2">
            {statusData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[item.name] || '#94a3b8' }}></div>
                  <span className="text-on-surface-variant font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-on-surface tabular-nums">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Placements */}
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/12">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-headline font-bold text-lg text-on-surface">Kampanye Aktif</h4>
              <p className="text-xs text-on-surface-variant mt-0.5">Lowongan yang sedang berjalan</p>
            </div>
            <Link href="/dashboard/campaigns" className="text-primary text-xs font-bold hover:text-primary-dim transition-colors flex items-center gap-1 shrink-0">
              Lihat Semua <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(data?.priority_placements || []).map((job) => (
              <Link
                href={`/dashboard/applicants?campaign=${encodeURIComponent(job.title)}`}
                key={job.id}
                className="p-4 rounded-xl border border-outline-variant/12 hover:border-primary/25 hover:shadow-md hover:shadow-primary/5 hover:-translate-y-0.5 transition-all duration-300 group block bg-surface-container-lowest"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-primary/8 rounded-lg flex items-center justify-center group-hover:bg-primary/15 transition-colors">
                    <span className="material-symbols-outlined text-primary text-lg">work</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate group-hover:text-primary transition-colors">{job.title}</p>
                    <p className="text-[11px] text-on-surface-variant truncate">{job.department || '-'} • {job.location || '-'}</p>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="text-xs text-on-surface-variant">
                    <span className="font-bold text-primary tabular-nums">{job.applicants_count}</span> Pelamar
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase ${
                    job.priority === 'high' ? 'bg-error/10 text-error'
                      : job.priority === 'medium' ? 'bg-amber-500/10 text-amber-600'
                        : 'bg-surface-container-high text-on-surface-variant'
                  }`}>
                    {job.priority || 'normal'}
                  </span>
                </div>
              </Link>
            ))}
            {(!data?.priority_placements || data.priority_placements.length === 0) && (
              <div className="col-span-2 py-12 text-center bg-surface-container-low rounded-xl border border-dashed border-outline-variant/25">
                <span className="material-symbols-outlined text-4xl text-outline-variant/40 mb-2 block">campaign</span>
                <p className="text-on-surface-variant text-sm font-medium">Belum ada kampanye aktif.</p>
                <Link href="/dashboard/campaigns?create=true" className="text-primary text-xs font-bold mt-2 inline-block hover:underline">Buat Kampanye Baru</Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Applicants */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/12">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h4 className="font-headline font-bold text-lg text-on-surface">Pelamar Terbaru</h4>
              <p className="text-xs text-on-surface-variant mt-0.5">Baru saja mendaftar</p>
            </div>
            <Link href="/dashboard/applicants" className="text-primary text-xs font-bold hover:text-primary-dim transition-colors shrink-0">
              Semua
            </Link>
          </div>
          <div className="space-y-1.5">
            {(data?.recent_applicants || []).map((talent) => (
              <Link
                href={`/dashboard/applicants?focus=${talent.id}#applicant-detail-pane`}
                key={talent.id}
                className="flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-surface-container transition-colors group block"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center text-primary font-bold text-[11px] shrink-0">
                  {talent.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-on-surface truncate group-hover:text-primary transition-colors">{talent.name}</p>
                  <p className="text-[11px] text-on-surface-variant truncate">{talent.role}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] text-on-surface-variant">{talent.time_ago}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${STATUS_CHIP[talent.status] || 'bg-surface-container-high text-on-surface-variant'}`}>
                    {talent.status}
                  </span>
                </div>
              </Link>
            ))}
            {(!data?.recent_applicants || data.recent_applicants.length === 0) && (
              <div className="py-8 text-center">
                <span className="material-symbols-outlined text-3xl text-outline-variant/40 block mb-2">person_search</span>
                <p className="text-xs text-on-surface-variant">Belum ada pelamar baru.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Device Breakdown */}
      <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/12">
        <h4 className="font-headline font-bold text-lg text-on-surface mb-1">Sumber Perangkat</h4>
        <p className="text-xs text-on-surface-variant mb-5">Perangkat yang digunakan pelamar untuk mengakses form pendaftaran</p>

        {totalDevices > 0 ? (
          <div>
            <div className="flex h-3 w-full rounded-full overflow-hidden mb-4 bg-surface-container gap-0.5">
              {deviceData.map((item) => (
                <div
                  key={item.name}
                  style={{ width: `${(item.value / totalDevices) * 100}%`, backgroundColor: DEVICE_COLORS[item.name] || '#94a3b8' }}
                  className="h-full transition-all duration-700"
                  title={`${item.name}: ${item.value}`}
                ></div>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {deviceData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: DEVICE_COLORS[item.name] || '#94a3b8' }}></div>
                  <span className="text-on-surface-variant font-medium">{item.name}</span>
                  <span className="text-on-surface font-bold ml-1 tabular-nums">{item.value}</span>
                  <span className="text-on-surface-variant text-xs ml-0.5">({Math.round((item.value / totalDevices) * 100)}%)</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-on-surface-variant text-sm">Belum ada data analitik perangkat.</div>
        )}
      </div>
    </div>
  );
}
