import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { motion } from 'framer-motion';
import Sheet from '@/components/ui/Sheet';
import { EVENTS } from '@/lib/auditEvents';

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

  return (
    <Sheet
      open={isOpen}
      onClose={onClose}
      title="Perjalanan sesi"
      description={<span className="font-mono">ID {sessionId}</span>}
    >
      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="hbm-skeleton h-20 rounded-xl" />)}</div>
      ) : logs.length === 0 ? (
        <p className="py-10 text-center type-body text-on-surface-variant">Tidak ada aktivitas tercatat untuk sesi ini.</p>
      ) : (
        <ol className="relative ml-4 space-y-5 border-l-2 border-primary/15">
          {logs.map((log, i) => {
            const ev = EVENTS[log.event_type] ?? { label: log.event_type, className: 'bg-white text-on-surface-variant ring-outline-variant/50', icon: 'history' };
            return (
              <motion.li key={log.id} className="relative pl-7" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
                <span className={`absolute -left-[17px] top-0.5 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-white ${ev.className}`}>
                  <span className="material-symbols-outlined text-[16px]">{ev.icon}</span>
                </span>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="type-heading text-on-surface">{ev.label}</span>
                  <span className="type-meta tabular-nums text-outline">{format(new Date(log.created_at), 'HH:mm:ss', { locale: id })}</span>
                </div>
                <p className="mt-0.5 type-meta text-on-surface-variant">
                  {[log.campaign?.title, log.device_type].filter(Boolean).join(' · ')}
                </p>
                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-outline-variant/50 p-3 font-mono type-meta text-on-surface-variant">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                )}
              </motion.li>
            );
          })}
        </ol>
      )}
    </Sheet>
  );
}
