'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import MessageBuilder from '@/components/dashboard/MessageBuilder';
import Button from '@/components/ui/Button';
import StatusPill from '@/components/ui/StatusPill';
import Skeleton from '@/components/ui/Skeleton';
import { springSoft } from '@/lib/motion';
import {
  ApplicantStatus,
  MessageTemplateRecord,
  STATUS_LABELS,
} from '@/lib/messageTemplate';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

const STATUS_HINT: Record<ApplicantStatus, string> = {
  interviewing: 'Undangan interview — tanggal & jam diisi saat mengirim.',
  qualified: 'Kabar diterima untuk kandidat yang lolos.',
  rejected: 'Pemberitahuan sopan untuk kandidat yang belum lolos.',
};

const STARTER_BODY = [
  'Halo {nama},',
  '',
  'Terima kasih telah melamar posisi {posisi}.',
  '',
  'Terima kasih,',
  'HR Team - HBM',
].join('\n');

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

export default function MessageTemplatesPage() {
  const [templates, setTemplates] = useState<MessageTemplateRecord[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async (selectAfter?: number) => {
    try {
      const res = await fetch(`${API}/api/message-templates`, { headers: authHeaders() });
      const json = await res.json();
      if (json.status === 'success') {
        setTemplates(json.data);
        if (selectAfter !== undefined) setSelectedId(selectAfter);
        setError(null);
      } else {
        setError(json.message || 'Gagal memuat template.');
      }
    } catch {
      setError('Koneksi gagal. Periksa jaringan Anda.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const selected = useMemo(
    () => templates.find((t) => t.id === selectedId) ?? null,
    [templates, selectedId],
  );

  const grouped = useMemo(() => {
    const out: Record<ApplicantStatus, MessageTemplateRecord[]> = {
      interviewing: [], qualified: [], rejected: [],
    };
    for (const t of templates) out[t.status]?.push(t);
    return out;
  }, [templates]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch(`${API}/api/message-templates`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: 'Template Baru',
          status: 'interviewing',
          body: STARTER_BODY,
          default_time: '09:00',
          default_lead_days: 3,
        }),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        await fetchTemplates(json.data.id);
      } else {
        toast.error(json.message || 'Gagal membuat template.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan Anda.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-64" />
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
      </div>
    );
  }

  // === Tampilan builder ===
  if (selected) {
    const canDelete = grouped[selected.status].length > 1;

    return (
      <div className="space-y-5 hbm-reveal">
        <header className="flex items-start gap-3">
          <button
            onClick={() => setSelectedId(null)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-on-surface-variant shadow-float transition-colors hover:text-primary"
            aria-label="Kembali ke daftar template"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="type-title truncate text-on-surface">{selected.name}</h1>
              <StatusPill status={selected.status} />
              {selected.is_default && <span className="rounded-full px-2 py-0.5 type-meta font-bold text-primary ring-1 ring-inset ring-primary/25">Utama</span>}
            </div>
            <p className="mt-0.5 type-meta text-on-surface-variant">Dipakai saat status pelamar diubah ke {STATUS_LABELS[selected.status]}.</p>
          </div>
        </header>

        <div className="rounded-2xl bg-white p-4 shadow-float sm:p-6">
          <MessageBuilder
            key={selected.id}
            template={selected}
            canDelete={canDelete}
            onChanged={(selectId) => {
              // Tanpa id berarti template dihapus -> kembali ke daftar.
              if (selectId === undefined) setSelectedId(null);
              fetchTemplates(selectId);
            }}
          />
        </div>
      </div>
    );
  }

  // === Tampilan daftar: dikelompokkan per status, tiap template satu baris ===
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4 hbm-reveal">
        <div>
          <h1 className="type-display text-on-surface">Template Pesan</h1>
          <p className="mt-1 type-body text-on-surface-variant">Pesan WhatsApp yang dikirim ke kandidat saat statusnya diubah.</p>
        </div>
        <Button icon="add" loading={creating} onClick={handleCreate} className="max-sm:w-full">Template baru</Button>
      </header>

      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-error/30 px-4 py-3 type-body font-semibold text-error">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {error}
        </p>
      )}

      {(Object.keys(STATUS_LABELS) as ApplicantStatus[]).map((status, gi) => (
        <motion.section
          key={status}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springSoft, delay: gi * 0.08 }}
          className="rounded-2xl bg-white shadow-float"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-outline-variant/30 px-5 py-3.5">
            <StatusPill status={status} />
            <p className="type-meta text-on-surface-variant">{STATUS_HINT[status]}</p>
          </div>
          {grouped[status].length === 0 ? (
            <p className="px-5 py-5 type-body italic text-outline">Belum ada template untuk status ini.</p>
          ) : (
            <ul className="divide-y divide-outline-variant/20">
              {grouped[status].map((t) => (
                <li key={t.id}>
                  <button onClick={() => setSelectedId(t.id)} className="group flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-primary/[0.03]">
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate type-heading text-on-surface group-hover:text-primary">{t.name}</span>
                        {t.is_default && <span className="shrink-0 rounded-full px-2 py-0.5 type-meta font-bold text-primary ring-1 ring-inset ring-primary/25">Utama</span>}
                      </span>
                      <span className="mt-1 block whitespace-pre-line type-meta text-on-surface-variant line-clamp-2">{t.body}</span>
                    </span>
                    <span className="material-symbols-outlined mt-0.5 text-outline transition-transform group-hover:translate-x-1 group-hover:text-primary">chevron_right</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </motion.section>
      ))}
    </div>
  );
}
