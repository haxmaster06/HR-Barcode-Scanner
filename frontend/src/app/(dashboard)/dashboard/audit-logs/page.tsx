'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import SessionTimeline from '@/components/dashboard/SessionTimeline';
import echo from '@/lib/echo';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({
    total_views: 0,
    total_started: 0,
    total_submitted: 0,
    conversion_rate: 0
  });
  
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filters
  const [campaignId, setCampaignId] = useState('');
  const [eventType, setEventType] = useState('');
  const [dateRange, setDateRange] = useState('7'); // days
  const [campaignsList, setCampaignsList] = useState<any[]>([]);

  // Modal Session
  const [selectedSessionId, setSelectedSessionId] = useState('');

  // Bulk Delete Selection
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const fetchStats = async () => {
    try {
      const url = new URL(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/audit-logs/stats`);
      if (campaignId) url.searchParams.append('campaign_id', campaignId);
      url.searchParams.append('days', dateRange);

      const token = localStorage.getItem('token');
      const res = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setStats(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const fetchLogs = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const url = new URL(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/audit-logs`);
      url.searchParams.append('page', page.toString());
      if (campaignId) url.searchParams.append('campaign_id', campaignId);
      if (eventType) url.searchParams.append('event_type', eventType);
      
      const token = localStorage.getItem('token');
      const res = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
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

  const fetchCampaigns = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/campaigns`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setCampaignsList(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch campaigns', err);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  useEffect(() => {
    fetchStats();
    fetchLogs(true); // Initial fetch with loading state

    // Real-time WebSockets via Laravel Echo
    if (echo) {
      const channel = echo.channel('audit-logs');
      const handleAuditLogCreated = () => {
        // Refetch silently when a new log arrives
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
    if (!window.confirm('Yakin ingin menghapus audit log ini?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/audit-logs/${logId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      if (res.ok) {
        // Remove from selection if present
        setSelectedIds(prev => prev.filter(id => id !== logId));
        fetchStats();
        fetchLogs(false);
      }
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Yakin ingin menghapus ${selectedIds.length} audit log?`)) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/audit-logs/bulk-delete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ids: selectedIds })
      });
      if (res.ok) {
        setSelectedIds([]);
        fetchStats();
        fetchLogs(false);
      }
    } catch (err) {
      console.error('Bulk delete failed', err);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(logs.map(log => log.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (e: React.ChangeEvent<HTMLInputElement>, logId: number) => {
    if (e.target.checked) {
      setSelectedIds(prev => [...prev, logId]);
    } else {
      setSelectedIds(prev => prev.filter(id => id !== logId));
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const renderEventBadge = (type: string) => {
    const config: Record<string, string> = {
      qr_scan: 'bg-purple-100 text-purple-700',
      campaign_view: 'bg-blue-100 text-blue-700',
      form_start: 'bg-amber-100 text-amber-700',
      submission_success: 'bg-emerald-100 text-emerald-700',
      submission_failed: 'bg-red-100 text-red-700',
      file_upload_error: 'bg-orange-100 text-orange-700',
    };
    const c = config[type] || 'bg-surface-container text-on-surface';
    return (
      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${c}`}>
        {type.replace('_', ' ')}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">monitor_heart</span>
            Audit Log & Analisis
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">Pantau perjalanan pelamar dan performa rekrutmen secara real-time.</p>
        </div>
        
        {selectedIds.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="px-4 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl font-bold text-sm transition-colors border border-rose-200 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">delete</span>
            Hapus {selectedIds.length} Terpilih
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'QR Scan & Views', value: stats.total_views.toLocaleString(), icon: 'qr_code_scanner', color: 'text-blue-600', bg: 'bg-blue-100' },
          { label: 'Mulai Form', value: stats.total_started.toLocaleString(), icon: 'edit_document', color: 'text-amber-600', bg: 'bg-amber-100' },
          { label: 'Submit Berhasil', value: stats.total_submitted.toLocaleString(), icon: 'how_to_reg', color: 'text-emerald-600', bg: 'bg-emerald-100' },
          { label: 'Conversion Rate', value: `${stats.conversion_rate}%`, icon: 'trending_up', color: 'text-primary', bg: 'bg-primary/15' },
        ].map((stat, i) => (
          <div key={i} className="bg-surface-container-lowest rounded-2xl border border-outline-variant/15 p-5 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg}`}>
              <span className={`material-symbols-outlined ${stat.color}`}>{stat.icon}</span>
            </div>
            <div>
              <p className="text-xs font-bold text-outline-variant uppercase tracking-wider">{stat.label}</p>
              <h3 className="text-2xl font-black text-on-surface">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Heatmap Section */}
      {(() => {
        const heatmapData = (() => {
          if (!stats.traffic_heatmap || stats.traffic_heatmap.length === 0) return null;
          const hours = Array.from({length: 24}, (_, i) => i);
          const dates = Array.from(new Set(stats.traffic_heatmap.map((d: any) => d.date))).sort() as string[];
          if (dates.length === 0) return null;
          const maxCount = Math.max(...stats.traffic_heatmap.map((d: any) => d.count), 1);
          return { hours, dates, data: stats.traffic_heatmap, maxCount };
        })();

        if (!heatmapData) return null;

        return (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/15 shadow-sm p-6 overflow-x-auto">
            <h3 className="text-sm font-bold text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">bar_chart</span>
              Traffic Heatmap (Jam vs Tanggal)
            </h3>
            <div className="flex gap-2 min-w-max">
              {/* Y-axis Labels */}
              <div className="flex flex-col gap-1 pr-2 border-r border-outline-variant/15">
                <div className="h-6"></div>
                {heatmapData.hours.map(h => (
                  <div key={h} className="h-6 flex items-center justify-end text-[10px] font-bold text-outline-variant w-12">
                    {h.toString().padStart(2, '0')}:00
                  </div>
                ))}
              </div>
              
              {/* Heatmap Grid */}
              <div className="flex gap-1 flex-1">
                {heatmapData.dates.map((date: string) => (
                  <div key={date} className="flex flex-col gap-1 flex-1 min-w-[40px] max-w-[60px]">
                    <div className="h-6 flex items-center justify-center text-[10px] font-bold text-outline-variant whitespace-nowrap px-1">
                      {format(new Date(date), 'dd MMM', { locale: id })}
                    </div>
                    {heatmapData.hours.map(h => {
                      const point = heatmapData.data.find((d: any) => d.date === date && d.hour === h);
                      const count = point ? point.count : 0;
                      const intensity = count === 0 ? 0 : Math.max(0.15, count / heatmapData.maxCount);
                      
                      return (
                        <div 
                          key={`${date}-${h}`} 
                          className="h-6 w-full rounded-sm bg-primary transition-all hover:ring-2 hover:ring-primary/50 cursor-help relative group"
                          style={{ opacity: count === 0 ? 0.03 : intensity }}
                        >
                          <div className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] py-1 px-2 rounded whitespace-nowrap z-10 pointer-events-none transition-opacity">
                            {count} aktivitas pada {h.toString().padStart(2, '0')}:00
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Filters & Table */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/15 shadow-sm overflow-hidden flex flex-col">
        {/* Filters */}
        <div className="p-4 border-b border-outline-variant/15 bg-surface-container-low/50 flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <select
              value={campaignId}
              onChange={(e) => { setCampaignId(e.target.value); setPage(1); }}
              className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-lg px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="">Semua Kampanye</option>
              {campaignsList.map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          
          <div className="flex-1 min-w-[150px]">
            <select
              value={eventType}
              onChange={(e) => { setEventType(e.target.value); setPage(1); }}
              className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-lg px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="">Semua Event</option>
              <option value="qr_scan">QR Scan</option>
              <option value="campaign_view">View</option>
              <option value="form_start">Form Start</option>
              <option value="submission_success">Success</option>
              <option value="submission_failed">Failed</option>
            </select>
          </div>

          <div className="flex-1 min-w-[150px]">
            <select
              value={dateRange}
              onChange={(e) => { setDateRange(e.target.value); setPage(1); }}
              className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-lg px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="1">Hari Ini</option>
              <option value="7">7 Hari Terakhir</option>
              <option value="30">30 Hari Terakhir</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/15">
                <th className="py-4 px-6 w-12">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded text-primary border-outline-variant/40 focus:ring-primary"
                    onChange={handleSelectAll}
                    checked={logs.length > 0 && selectedIds.length === logs.length}
                  />
                </th>
                <th className="py-4 px-6 text-[11px] font-black uppercase tracking-widest text-outline-variant">Waktu</th>
                <th className="py-4 px-6 text-[11px] font-black uppercase tracking-widest text-outline-variant">Kampanye</th>
                <th className="py-4 px-6 text-[11px] font-black uppercase tracking-widest text-outline-variant">Event</th>
                <th className="py-4 px-6 text-[11px] font-black uppercase tracking-widest text-outline-variant">IP & Device</th>
                <th className="py-4 px-6 text-[11px] font-black uppercase tracking-widest text-outline-variant">Session</th>
                <th className="py-4 px-6 text-[11px] font-black uppercase tracking-widest text-outline-variant text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-4xl mb-2 opacity-50">search_off</span>
                    <p>Tidak ada data log yang ditemukan.</p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className={`border-b border-slate-50 hover:bg-surface-container-low/50 transition-colors ${selectedIds.includes(log.id) ? 'bg-primary/10/30' : ''}`}>
                    <td className="py-4 px-6">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded text-primary border-outline-variant/40 focus:ring-primary"
                        checked={selectedIds.includes(log.id)}
                        onChange={(e) => handleSelectOne(e, log.id)}
                      />
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-sm font-bold text-on-surface">
                        {format(new Date(log.created_at), 'dd MMM yyyy', { locale: id })}
                      </div>
                      <div className="text-xs text-on-surface-variant">
                        {format(new Date(log.created_at), 'HH:mm:ss', { locale: id })}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-sm font-medium text-on-surface">
                        {log.campaign?.title || '-'}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      {renderEventBadge(log.event_type)}
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-xs font-mono text-on-surface-variant">{log.ip_address}</div>
                      <div className="text-xs text-outline-variant capitalize flex items-center gap-1 mt-1">
                        <span className="material-symbols-outlined text-[14px]">
                          {log.device_type === 'mobile' ? 'smartphone' : 'computer'}
                        </span>
                        {log.device_type}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-[10px] font-mono bg-surface-container text-on-surface-variant px-2 py-1 rounded inline-block truncate max-w-[100px]">
                        {log.session_id}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedSessionId(log.session_id)}
                          className="p-2 text-primary bg-primary/10 hover:bg-primary/15 rounded-lg transition-colors inline-flex items-center"
                          title="Lihat Timeline Sesi"
                        >
                          <span className="material-symbols-outlined text-[18px]">timeline</span>
                        </button>
                        <button
                          onClick={() => handleDeleteSingle(log.id)}
                          className="p-2 text-rose-500 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors inline-flex items-center"
                          title="Hapus Log"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && totalItems > 0 && (
          <div className="p-4 border-t border-outline-variant/15 flex items-center justify-between bg-surface-container-low/50">
            <span className="text-sm text-on-surface-variant">
              Menampilkan <span className="font-bold text-on-surface">{(page - 1) * 15 + 1}</span> - <span className="font-bold text-on-surface">{Math.min(page * 15, totalItems)}</span> dari <span className="font-bold text-on-surface">{totalItems}</span> log
            </span>
            
            <div className="flex gap-1">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-outline-variant/25 text-on-surface-variant hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              
              <div className="px-4 h-8 flex items-center justify-center text-sm font-bold text-on-surface">
                {page} / {totalPages}
              </div>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-outline-variant/25 text-on-surface-variant hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <SessionTimeline 
        isOpen={!!selectedSessionId} 
        sessionId={selectedSessionId} 
        onClose={() => setSelectedSessionId('')} 
      />
    </div>
  );
}
