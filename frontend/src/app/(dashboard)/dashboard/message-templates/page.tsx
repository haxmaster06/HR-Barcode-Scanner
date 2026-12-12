'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import MessageBuilder from '@/components/dashboard/MessageBuilder';
import {
  ApplicantStatus,
  MessageTemplateRecord,
  STATUS_LABELS,
} from '@/lib/messageTemplate';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

const STATUS_STYLE: Record<ApplicantStatus, { icon: string; chip: string }> = {
  interviewing: { icon: 'groups', chip: 'bg-blue-50 text-blue-700 border-blue-200' },
  qualified: { icon: 'check_circle', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { icon: 'cancel', chip: 'bg-red-50 text-red-600 border-red-200' },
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
        setError(json.message || 'Gagal membuat template.');
      }
    } catch {
      setError('Koneksi gagal. Periksa jaringan Anda.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-surface-container-lowest rounded-2xl"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 bg-surface-container-lowest rounded-xl"></div>)}</div>
          <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl h-[420px]"></div>
        </div>
      </div>
    );
  }

  // === Tampilan builder ===
  if (selected) {
    const canDelete = grouped[selected.status].length > 1;

    return (
      <div className="space-y-5 pb-24 lg:pb-8 hbm-reveal">
        <header className="flex items-center gap-4 bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/15 shadow-sm">
          <button
            onClick={() => setSelectedId(null)}
            className="w-10 h-10 shrink-0 rounded-xl bg-surface-container-low border border-outline-variant/25 flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-all"
            aria-label="Kembali ke daftar template"
          >
            <span className="material-symbols-outlined text-xl">arrow_back</span>
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-headline font-bold text-on-surface truncate">{selected.name}</h1>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border pb-[3px] ${STATUS_STYLE[selected.status].chip}`}>
                {STATUS_LABELS[selected.status]}
              </span>
              {selected.is_default && (
                <span className="bg-primary/10 text-primary text-[10px] font-black uppercase px-2 py-0.5 rounded-md border border-primary/15 pb-[3px]">
                  Utama
                </span>
              )}
            </div>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Pesan ini dipakai saat status pelamar diubah ke {STATUS_LABELS[selected.status]}.
            </p>
          </div>
        </header>

        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/15 p-4 sm:p-6 shadow-sm">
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

  // === Tampilan daftar ===
  return (
    <div className="space-y-6 pb-24 lg:pb-8 hbm-reveal">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-2xl ambient-shadow border border-outline-variant/20">
        <div>
          <h1 className="text-xl sm:text-2xl font-headline font-extrabold text-on-surface tracking-tight">Template Pesan</h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1 font-medium">
            Susun sendiri pesan WhatsApp yang dikirim ke kandidat saat status mereka diubah.
          </p>
        </div>
        <button
          onClick={handleCreate}
          disabled={creating}
          className="signature-texture-cta flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-on-primary disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">{creating ? 'progress_activity' : 'add'}</span>
          Template Baru
        </button>
      </header>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-error/10 text-error border border-error/20 text-xs font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">error</span>
          {error}
        </div>
      )}

      <div className="space-y-6">
        {(Object.keys(STATUS_LABELS) as ApplicantStatus[]).map((status) => (
          <section key={status}>
            <div className="flex items-center gap-2 mb-2.5 px-0.5">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">{STATUS_STYLE[status].icon}</span>
              <h2 className="text-xs font-bold text-outline-variant uppercase tracking-widest">
                Status {STATUS_LABELS[status]}
              </h2>
            </div>

            {grouped[status].length === 0 ? (
              <p className="text-xs text-on-surface-variant px-4 py-5 rounded-xl border border-dashed border-outline-variant/40">
                Belum ada template untuk status ini.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {grouped[status].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className="text-left p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/20 hover:border-primary/40 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-headline font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                        {t.name}
                      </h3>
                      {t.is_default && (
                        <span className="shrink-0 bg-primary/10 text-primary text-[9px] font-black uppercase px-1.5 py-0.5 rounded border border-primary/15">
                          Utama
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-on-surface-variant mt-1.5 line-clamp-3 whitespace-pre-wrap leading-relaxed">
                      {t.body}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
