import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

interface SessionTimelineProps {
  sessionId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function SessionTimeline({ sessionId, isOpen, onClose }: SessionTimelineProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && sessionId) {
      setLoading(true);
      const token = localStorage.getItem('token');
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/audit-logs/sessions/${sessionId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      })
        .then(res => res.json())
        .then(data => {
          if (data.status === 'success') {
            setLogs(data.data);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, sessionId]);

  if (!isOpen) return null;

  const eventConfig: Record<string, { color: string, icon: string, label: string }> = {
    qr_scan: { color: 'bg-purple-100 text-purple-700 border-purple-200', icon: 'qr_code_scanner', label: 'QR Scan' },
    campaign_view: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: 'visibility', label: 'Lihat Kampanye' },
    form_start: { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: 'edit_note', label: 'Mulai Form' },
    submission_success: { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: 'check_circle', label: 'Submit Berhasil' },
    submission_failed: { color: 'bg-red-100 text-red-700 border-red-200', icon: 'error', label: 'Submit Gagal' },
    file_upload_error: { color: 'bg-orange-100 text-orange-700 border-orange-200', icon: 'upload_file', label: 'Upload Error' },
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-outline-variant/15 bg-surface-container-low/50">
          <div>
            <h3 className="font-bold text-on-surface text-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">timeline</span>
              Timeline Sesi
            </h3>
            <p className="text-xs font-mono text-on-surface-variant mt-1 truncate max-w-[200px] sm:max-w-[300px]">
              ID: {sessionId}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-outline-variant hover:text-on-surface-variant hover:bg-surface-container rounded-full transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant">
              <span className="material-symbols-outlined text-4xl mb-2 opacity-50">history_toggle_off</span>
              <p>Tidak ada data timeline untuk sesi ini.</p>
            </div>
          ) : (
            <div className="relative border-l-2 border-outline-variant/15 ml-3 md:ml-4 space-y-8">
              {logs.map((log, idx) => {
                const config = eventConfig[log.event_type] || { color: 'bg-surface-container text-on-surface border-outline-variant/25', icon: 'history', label: log.event_type };
                
                return (
                  <div key={log.id} className="relative pl-6 sm:pl-8 group">
                    {/* Timeline Node */}
                    <div className={`absolute -left-[17px] top-1 w-8 h-8 rounded-full border-4 border-white shadow-sm flex items-center justify-center ${config.color}`}>
                      <span className="material-symbols-outlined text-[14px]">{config.icon}</span>
                    </div>

                    {/* Content Card */}
                    <div className="bg-surface-container-lowest border border-outline-variant/15 rounded-xl p-4 shadow-sm group-hover:shadow-md group-hover:border-outline-variant/25 transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${config.color}`}>
                          {config.label}
                        </span>
                        <span className="text-xs font-medium text-outline-variant">
                          {format(new Date(log.created_at), 'HH:mm:ss', { locale: id })}
                        </span>
                      </div>
                      
                      <div className="text-sm text-on-surface-variant mt-2 space-y-1">
                        {log.campaign && (
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[14px] text-outline-variant">work</span>
                            <span className="font-medium text-on-surface">{log.campaign.title}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[14px] text-outline-variant">devices</span>
                          <span className="capitalize">{log.device_type}</span>
                        </div>
                        
                        {log.metadata && Object.keys(log.metadata).length > 0 && (
                          <div className="mt-3 bg-surface-container-low rounded-lg p-3 border border-outline-variant/15">
                            <pre className="text-[10px] sm:text-xs font-mono text-on-surface-variant overflow-x-auto">
                              {JSON.stringify(log.metadata, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
