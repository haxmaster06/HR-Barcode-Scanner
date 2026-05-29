'use client';

import { useState, useEffect, useCallback } from 'react';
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

const STATUS_COLORS: Record<string, string> = { Pending: '#3b82f6', Interviewing: '#f59e0b', Qualified: '#10b981', Rejected: '#ef4444' };
const DEVICE_COLORS: Record<string, string> = { Mobile: '#6366f1', Desktop: '#8b5cf6', Tablet: '#ec4899', Unknown: '#94a3b8' };

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs border border-slate-700">
        <p className="font-bold mb-1">{label}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} style={{ color: entry.color }} className="font-medium">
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
      const handleApplicantApplied = () => {
        fetchDashboard(false);
      };
      const handleApplicantSubmitted = () => {
        fetchDashboard(false);
      };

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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-surface-container-lowest rounded-2xl p-6 h-32"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl h-80"></div>
          <div className="bg-surface-container-lowest rounded-2xl h-80"></div>
        </div>
      </div>
    );
  }

  const statusData = Object.entries(data?.status_pipeline || {}).map(([name, value]) => ({ name, value }));
  const totalStatus = statusData.reduce((sum, d) => sum + d.value, 0);

  const deviceData = Object.entries(data?.device_breakdown || {}).map(([name, value]) => ({ name, value }));
  const totalDevices = deviceData.reduce((sum, d) => sum + d.value, 0);

  const stats = [
    {
      title: 'Total Pelamar',
      value: data?.stats.total_applicants.value || 0,
      trend: data?.stats.total_applicants.trend || '+0%',
      icon: 'group',
      gradient: 'from-indigo-500 to-blue-600',
      bgLight: 'bg-indigo-50',
      textColor: 'text-indigo-600',
    },
    {
      title: 'Terkualifikasi',
      value: data?.stats.qualified_candidates.value || 0,
      trend: `${data?.stats.qualified_candidates.match_rate || 0}% Match`,
      icon: 'verified',
      gradient: 'from-emerald-500 to-teal-600',
      bgLight: 'bg-emerald-50',
      textColor: 'text-emerald-600',
    },
    {
      title: 'Ditolak',
      value: data?.stats.rejected.value || 0,
      trend: data?.stats.rejected.trend || '+0%',
      icon: 'person_off',
      gradient: 'from-rose-500 to-pink-600',
      bgLight: 'bg-rose-50',
      textColor: 'text-rose-600',
    },
    {
      title: 'Kampanye Aktif',
      value: data?.stats.active_campaigns.value || 0,
      trend: 'Sedang berjalan',
      icon: 'campaign',
      gradient: 'from-amber-500 to-orange-600',
      bgLight: 'bg-amber-50',
      textColor: 'text-amber-600',
    },
    {
      title: 'Rata-rata Skor',
      value: data?.stats?.avg_score?.value || 0,
      trend: 'Keseluruhan',
      icon: 'analytics',
      gradient: 'from-violet-500 to-purple-600',
      bgLight: 'bg-violet-50',
      textColor: 'text-violet-600',
    },
    {
      title: 'Skor Tertinggi',
      value: data?.stats?.high_score?.value || 0,
      trend: 'Top Performer',
      icon: 'military_tech',
      gradient: 'from-fuchsia-500 to-pink-600',
      bgLight: 'bg-fuchsia-50',
      textColor: 'text-fuchsia-600',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-headline font-extrabold text-slate-800 tracking-tight mb-1">
            Ringkasan Performa
          </h1>
          <p className="text-slate-500 text-sm">
            Berikut adalah aktivitas terbaru pada kampanye rekrutmen Anda.
          </p>
        </div>
        <Link
          href="/dashboard/campaigns?create=true"
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 hover:shadow-indigo-300 hover:scale-[1.02] active:scale-[0.98] transition-all w-full sm:w-auto"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          Buat Kampanye
        </Link>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-5">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="relative bg-white rounded-2xl p-5 border border-slate-100 hover:shadow-lg hover:shadow-slate-100 hover:border-slate-200 transition-all duration-300 group overflow-hidden"
          >
            <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl ${stat.gradient} opacity-[0.06] rounded-bl-[60px] transition-all group-hover:opacity-[0.12]`}></div>
            <div className="flex items-start justify-between mb-4">
              <div className={`w-11 h-11 rounded-xl ${stat.bgLight} flex items-center justify-center`}>
                <span className={`material-symbols-outlined text-xl ${stat.textColor}`}>{stat.icon}</span>
              </div>
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${stat.bgLight} ${stat.textColor}`}>
                {stat.trend}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">{stat.title}</p>
            <p className="text-3xl font-extrabold text-slate-800 font-headline">{stat.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Area / Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="font-headline font-bold text-lg text-slate-800">Tren Pelamar</h4>
              <p className="text-xs text-slate-400 mt-0.5">Volume pendaftaran kandidat</p>
            </div>
            <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
              <button
                onClick={() => setChartMode('daily')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${chartMode === 'daily' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                30 Hari
              </button>
              <button
                onClick={() => setChartMode('monthly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${chartMode === 'monthly' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                6 Bulan
              </button>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'monthly' ? (
                <BarChart data={data?.monthly_summary || []} barGap={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={35} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
                    iconType="circle"
                    iconSize={8}
                  />
                  <Bar dataKey="count" name="Total Pelamar" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="qualified" name="Terkualifikasi" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              ) : (
                <AreaChart data={data?.velocity || []}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval={2} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={30} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Pelamar"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fill="url(#colorCount)"
                    dot={{ r: 3, fill: '#6366f1', strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#6366f1', stroke: '#fff', strokeWidth: 3 }}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Pipeline Donut */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <h4 className="font-headline font-bold text-lg text-slate-800 mb-1">Pipeline Status</h4>
          <p className="text-xs text-slate-400 mb-4">Distribusi pelamar saat ini</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                  strokeWidth={0}
                >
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
                        <div className="bg-slate-800 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs border border-slate-700">
                          <p className="font-bold">{d.name}</p>
                          <p className="text-slate-300">{d.value} pelamar ({pct}%)</p>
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
                  <span className="text-slate-600 font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-slate-800">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Placements */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-headline font-bold text-lg text-slate-800">Kampanye Aktif</h4>
              <p className="text-xs text-slate-400 mt-0.5">Lowongan yang sedang berjalan</p>
            </div>
            <Link href="/dashboard/campaigns" className="text-indigo-600 text-xs font-bold hover:text-indigo-500 transition-colors flex items-center gap-1">
             Lihat Semua <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(data?.priority_placements || []).map((job) => (
              <Link
                href={`/dashboard/applicants?campaign=${encodeURIComponent(job.title)}`}
                key={job.id}
                className="p-4 rounded-xl border border-slate-100 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-50 transition-all duration-300 group block"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center group-hover:bg-indigo-100 transition-colors">
                    <span className="material-symbols-outlined text-indigo-400 group-hover:text-indigo-600 transition-colors text-lg">work</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">{job.title}</p>
                    <p className="text-[11px] text-slate-400">{job.department || '-'} • {job.location || '-'}</p>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="text-xs text-slate-500">
                    <span className="font-bold text-indigo-600">{job.applicants_count}</span> Pelamar
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase ${
                    job.priority === 'high'
                      ? 'bg-rose-50 text-rose-600'
                      : job.priority === 'medium'
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-slate-50 text-slate-500'
                  }`}>
                    {job.priority || 'normal'}
                  </span>
                </div>
              </Link>
            ))}
            {(!data?.priority_placements || data.priority_placements.length === 0) && (
              <div className="col-span-2 py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <span className="material-symbols-outlined text-4xl text-slate-300 mb-2 block">campaign</span>
                <p className="text-slate-400 text-sm font-medium">Belum ada kampanye aktif.</p>
                <Link href="/dashboard/campaigns?create=true" className="text-indigo-600 text-xs font-bold mt-2 inline-block hover:underline">Buat Kampanye Baru</Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Applicants */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h4 className="font-headline font-bold text-lg text-slate-800">Pelamar Terbaru</h4>
              <p className="text-xs text-slate-400 mt-0.5">Baru saja mendaftar</p>
            </div>
            <Link href="/dashboard/applicants" className="text-indigo-600 text-xs font-bold hover:text-indigo-500 transition-colors">
              Semua
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.recent_applicants || []).map((talent) => (
              <Link
                href={`/dashboard/applicants?focus=${talent.id}#applicant-detail-pane`}
                key={talent.id}
                className="flex items-center gap-3.5 p-3 rounded-xl hover:bg-slate-50 transition-colors group block"
              >
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center text-slate-600 font-bold text-[11px] border border-slate-200">
                    {talent.initials}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-700 truncate group-hover:text-indigo-600 transition-colors">{talent.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{talent.role}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[10px] text-slate-400">{talent.time_ago}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded flex items-center justify-center uppercase ${
                    talent.status === 'pending' ? 'bg-blue-50 text-blue-600' :
                    talent.status === 'interviewing' ? 'bg-amber-50 text-amber-600' :
                    talent.status === 'qualified' ? 'bg-emerald-50 text-emerald-600' :
                    'bg-rose-50 text-rose-600'
                  }`}>
                    {talent.status}
                  </span>
                </div>
              </Link>
            ))}
            {(!data?.recent_applicants || data.recent_applicants.length === 0) && (
              <div className="py-8 text-center">
                <span className="material-symbols-outlined text-3xl text-slate-300 block mb-2">person_search</span>
                <p className="text-xs text-slate-400">Belum ada pelamar baru.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Device Breakdown */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100">
        <h4 className="font-headline font-bold text-lg text-slate-800 mb-1">Sumber Perangkat</h4>
        <p className="text-xs text-slate-400 mb-5">Perangkat yang digunakan pelamar untuk mengakses form pendaftaran</p>
        
        {totalDevices > 0 ? (
          <div>
            <div className="flex h-3 w-full rounded-full overflow-hidden mb-4 bg-slate-100">
              {deviceData.map((item) => {
                const width = `${(item.value / totalDevices) * 100}%`;
                return (
                  <div 
                    key={item.name} 
                    style={{ width, backgroundColor: DEVICE_COLORS[item.name] || '#94a3b8' }} 
                    className="h-full transition-all duration-500"
                    title={`${item.name}: ${item.value}`}
                  ></div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              {deviceData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: DEVICE_COLORS[item.name] || '#94a3b8' }}></div>
                  <span className="text-slate-600 font-medium">{item.name}</span>
                  <span className="text-slate-800 font-bold ml-1">{item.value}</span>
                  <span className="text-slate-400 text-xs ml-0.5">({Math.round((item.value / totalDevices) * 100)}%)</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400 text-sm">Belum ada data analitik perangkat.</div>
        )}
      </div>
    </div>
  );
}
